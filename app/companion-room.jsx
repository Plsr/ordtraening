import { animals, furniture } from "./companions";

export function CoinCount({ coins }) {
  return <span className="coin-count"><span aria-hidden="true">🪙</span> {coins ?? "–"} {coins === 1 ? "mønt" : "mønter"}</span>;
}

export function AnimalPicture({ animal, className = "", alt = "" }) {
  return <img className={`animal-picture ${className}`} src={animal.picture} alt={alt} draggable="false" />;
}

export function AnimalPicker({ selected, onChoose }) {
  return (
    <div className="room-options">
      {animals.map((animal, index) => (
        <button type="button" className={`animal-option color-${index}`} key={animal.id}
          aria-pressed={selected === undefined ? undefined : selected === animal.id}
          onClick={() => onChoose(animal.id)}>
          <AnimalPicture animal={animal} />
          {animal.name}
        </button>
      ))}
    </div>
  );
}

export function CompanionRoom({ room, animal, onChoose, onBuy }) {
  const ownedItems = furniture.filter(({ id }) => room.owned.includes(id));

  return (
    <div className="companion-room">
      <div className="prompt"><h1>Mit rum</h1></div>
      <div className="room-scene" role="img" aria-label={[animal.name, ...ownedItems.map(({ name }) => name)].join(", ")}>
        <span className="room-window" aria-hidden="true" />
        <span className="room-rug" aria-hidden="true" />
        <AnimalPicture animal={animal} className="room-animal" />
        {ownedItems.map((item) => (
          <span key={item.id} className={`room-item room-${item.id}`} aria-hidden="true">
            {item.emoji}
          </span>
        ))}
      </div>
      <fieldset className="animal-picker">
        <legend>Vælg en dyreven</legend>
        <AnimalPicker selected={animal.id} onChoose={onChoose} />
      </fieldset>
      <section className="room-shop" aria-labelledby="shop-title">
        <h2 id="shop-title">Butik</h2>
        <p>Få 1 mønt for hvert rigtigt svar og 2 for at gennemføre en læringsrunde.</p>
        <ul className="room-options">
          {furniture.map((item) => {
            const owned = room.owned.includes(item.id);
            const remaining = item.price - room.coins;
            return (
              <li className="shop-item" key={item.id}>
                <span className="shop-picture" aria-hidden="true">{item.emoji}</span>
                <strong>{item.name}</strong>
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
