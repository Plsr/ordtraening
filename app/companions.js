export const animals = [
  { id: "fox", name: "Ræv", picture: "/pictures/companion-fox.webp" },
  { id: "rabbit", name: "Kanin", picture: "/companions/rabbit.webp" },
  { id: "turtle", name: "Skildpadde", picture: "/companions/turtle.webp" },
];

export const wateringCan = { id: "watering-can", name: "Vandkande", price: 6 };

export const furniture = [
  { id: "plant", name: "Plante", emoji: "🪴", price: 4 },
  wateringCan,
  { id: "lamp", name: "Lampe", emoji: "💡", price: 13 },
  { id: "poster", name: "Stjernebillede", emoji: "🌟", price: 23 },
  { id: "shelf", name: "Boghylde", emoji: "📚", price: 34 },
  { id: "chest", name: "Legetøjskiste", emoji: "🧸", price: 47 },
  { id: "bed", name: "Raketseng", emoji: "🚀🛏️", price: 65 },
];

export const roomKey = "ordtraening:room:v1";
export const emptyRoom = { animal: null, coins: 0, owned: [], wateredAt: null };

export function readRoom(storage) {
  const raw = storage.getItem(roomKey);
  if (!raw) return emptyRoom;

  try {
    const saved = JSON.parse(raw);
    if (Number.isSafeInteger(saved?.coins) && saved.coins >= 0 && Array.isArray(saved.owned)) {
      // Older saves used the fox as a default even if the player never chose it.
      const defaultFox = saved.animal === "fox" && saved.animalChosen !== true;
      const animal = defaultFox ? null : animals.find(({ id }) => id === saved.animal)?.id ?? null;
      return {
        animal,
        coins: saved.coins,
        owned: furniture.filter(({ id }) => saved.owned.includes(id)).map(({ id }) => id),
        wateredAt: Number.isSafeInteger(saved.wateredAt) && saved.wateredAt >= 0
          && saved.wateredAt <= 8.64e15 ? saved.wateredAt : null,
      };
    }
  } catch {
    // Start with an empty room if the saved record is damaged.
  }

  return emptyRoom;
}

export function buyFurniture(room, item, now = Date.now()) {
  if (room.owned.includes(item.id) || room.coins < item.price) return room;
  return {
    ...room,
    coins: room.coins - item.price,
    owned: [...room.owned, item.id],
    wateredAt: item.id === "plant" ? now : room.wateredAt,
  };
}

export function plantIsDry(room, now) {
  return room.wateredAt === null
    || new Date(room.wateredAt).toDateString() !== new Date(now).toDateString();
}

export function waterPlant(room, now = Date.now()) {
  if (!room.owned.includes("plant") || !room.owned.includes(wateringCan.id) || !plantIsDry(room, now)) {
    return room;
  }
  return { ...room, wateredAt: now };
}

export function answerReward(correct, lastAnswer) {
  return Number(correct) + (lastAnswer ? 2 : 0);
}
