import { useEffect, useState } from "react";
import { animals, furniture, plantIsDry, wateringCan } from "./companions";

export function CoinCount({ coins }) {
  return <span className="coin-count"><span className="gold-coin" aria-hidden="true">★</span> {coins ?? "–"} {coins === 1 ? "mønt" : "mønter"}</span>;
}

export function AnimalPicture({ animal, className = "", alt = "" }) {
  return <img className={`animal-picture ${className}`} src={animal.picture} alt={alt} draggable="false" />;
}

export function AnimalPicker({ onChoose }) {
  return (
    <div className="room-options">
      {animals.map((animal, index) => (
        <button type="button" className={`animal-option color-${index}`} key={animal.id}
          onClick={() => onChoose(animal.id)}>
          <AnimalPicture animal={animal} />
          {animal.name}
        </button>
      ))}
    </div>
  );
}

function ShopPicture({ item }) {
  return item.id === wateringCan.id
    ? <span className="watering-can" />
    : item.emoji;
}

export function CompanionRoom({ room, animal, onBuy, onWater }) {
  const [now, setNow] = useState(Date.now);
  const [initialWatering] = useState(room.wateredAt);
  const ownedItems = furniture.filter(({ id }) => room.owned.includes(id));
  const hasPlant = room.owned.includes("plant");
  const hasCan = room.owned.includes(wateringCan.id);
  const dry = plantIsDry(room, now);
  const plantStatus = dry ? "Planten er tør" : "Planten har fået vand i dag";

  useEffect(() => {
    function refresh() {
      setNow(Date.now());
    }
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return (
    <div className="companion-room">
      <div className="prompt"><h1>Mit rum</h1></div>
      <div className="room-scene" role="img" aria-label={[animal.name, ...ownedItems.map(({ name }) => name)].join(", ")}>
        <span className="room-window" aria-hidden="true" />
        <span className="room-rug" aria-hidden="true" />
        <AnimalPicture animal={animal} className="room-animal" />
        {ownedItems.map((item) => (
          <span key={item.id} className={`room-item room-${item.id}${item.id === "plant" && dry ? " dry-plant" : ""}`} aria-hidden="true">
            <ShopPicture item={item} />
            {item.id === "plant" && !dry && room.wateredAt !== initialWatering && hasCan && (
              <span key={room.wateredAt} className="plant-splash">💧</span>
            )}
          </span>
        ))}
      </div>
      {hasPlant && (
        <section className="plant-care" aria-labelledby="plant-title">
          <div>
            <h2 id="plant-title">Pas din plante</h2>
            <p role="status">{plantStatus}.
              {!hasCan && " Køb en vandkande i butikken for at vande den."}
              {hasCan && dry && " Giv den vand, så bliver den frisk igen."}
              {hasCan && !dry && " Kom tilbage i morgen."}
            </p>
          </div>
          {hasCan && (
            <button type="button" className="menu-back" disabled={!dry} onClick={() => {
              setNow(Date.now());
              onWater();
            }}>
              <span aria-hidden="true">💧</span> Vand planten
            </button>
          )}
        </section>
      )}
      <section className="room-shop" aria-labelledby="shop-title">
        <h2 id="shop-title">Butik</h2>
        <p>Få 1 mønt for hvert rigtigt svar og 2 for at gennemføre en læringsrunde.</p>
        <ul className="room-options">
          {furniture.map((item) => {
            const owned = room.owned.includes(item.id);
            const remaining = item.price - room.coins;
            return (
              <li className="shop-item" key={item.id}>
                <span className="shop-picture" aria-hidden="true"><ShopPicture item={item} /></span>
                <strong>{item.name}</strong>
                {item.id === wateringCan.id && <small className="shop-item-state">Vand planten gratis</small>}
                {owned ? (
                  <span className="shop-item-state">I rummet</span>
                ) : (
                  <>
                    <button type="button" disabled={remaining > 0} onClick={() => onBuy(item)}
                      aria-label={`Køb ${item.name} for ${item.price} mønter`}>
                      {item.price} mønter
                    </button>
                    {remaining > 0 && (
                      <small className="shop-item-state">Mangler {remaining} {remaining === 1 ? "mønt" : "mønter"}</small>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
