// Drawn once for the website and the app. [picture, width, height]
export const PICTURES = {
  coins: [require("../../../public/images/coins.webp"), 579, 501],
  coin: [require("../../../public/images/coin-ink.webp"), 243, 280],
  receipt: [require("../../../public/images/receipt.webp"), 420, 720],
  envelope: [require("../../../public/images/envelope.webp"), 566, 589],
  padlock: [require("../../../public/images/padlock.webp"), 396, 560],
  magnifier: [require("../../../public/images/magnifier.webp"), 430, 520],
};

// Sheets that hold many views of one thing, shown one after the other. Android
// halves a picture with a side over 2048 px, so the wallet has two sheets here.
export const WALLET_VIEWS = [require("../../assets/wallet-turn-1.webp"), require("../../assets/wallet-turn-2.webp")];
export const COIN_VIEWS = [require("../../../public/images/coin-spin.webp")];
