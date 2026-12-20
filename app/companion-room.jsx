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
  return (
    <div className="companion-room">
      <div className="prompt"><h1>Mit rum</h1></div>
      <div className="room-scene" role="img" aria-label={[animal.name, ...furniture.filter(({ id }) => room.owned.includes(id)).map(({ name }) => name)].join(", ")}>
        <span className="room-window" aria-hidden="true" />
        <span className="room-rug" aria-hidden="true" />
        <AnimalPicture animal={animal} className="room-animal" />
        {furniture.filter(({ id }) => room.owned.includes(id)).map((item) => (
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
        <div className="shop-heading">
          <h2 id="shop-title">Butik</h2>
        </div>
        <p>Få 1 mønt for hvert rigtigt svar og 2 for at gennemføre en læringsrunde.</p>
        <ul className="room-options">
          {furniture.map((item) => {
            const owned = room.owned.includes(item.id);
            return (
              <li className="shop-item" key={item.id}>
                <span className="shop-picture" aria-hidden="true">{item.emoji}</span>
                <strong>{item.name}</strong>
                <button type="button" disabled={owned || room.coins < item.price} onClick={() => onBuy(item)}
                  aria-label={owned ? `${item.name} er i rummet` : `Køb ${item.name} for ${item.price} mønter`}>
                  {owned ? "I rummet" : `${item.price} mønter`}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
