'use strict';

// =====================================================================
// 5b. SHOP DATA: shop types, prices and where the shops are.
// Loaded before the world so the Janpath stall row can leave room for walk-in shops.
// Shops are built in 07b-shop-interiors.js and used in 23b-shops.js.
// Prices are rough 2025 Delhi street/market prices (CP and Janpath run a little dearer than the lanes).
// =====================================================================
// item: n = name, p = price in rupees, st = stamina it restores (food), inv = true keeps it in the bag, drink = a drink (Faizu gets only half from drinks, but a full refill from Fanta: 12b-characters.js), sut = a loose cigarette (lights up, see 23c-sutta.js)
const SHOP_TYPES = {
  kirana: { letter: 'K', col: '#e8892b', board: '#c8691a', rob: true, lines: ['Aur kuch?', 'Le lo bhaiya!'], goods: [0xd9372b, 0xf2c94c, 0x3c8dbc, 0x5aa55a], items: [
    { n: 'Cold drink', p: 20, st: 25, drink: 1 }, { n: 'Fanta', p: 40, st: 25, drink: 1 }, { n: 'Chips', p: 10, st: 12 }, { n: 'Gutka', p: 10, inv: true }, { n: 'Matchbox', p: 2, inv: true }] },
  paan: { letter: 'P', col: '#3fae4a', board: '#1f7d34', rob: true, lines: ['Paan lagau, bhaiya?', 'Aao bhaiya, kya doon?'], goods: [0x3fae4a, 0xf2c94c, 0xd9372b, 0xf4f4f4], items: [
    { n: 'Gold Flake', p: 18, st: 15, sut: 1 }, { n: 'Wills Navy Cut', p: 15, st: 15, sut: 1 }, { n: 'Classic Milds', p: 25, st: 15, sut: 1 },
    { n: 'Meetha paan', p: 30, st: 10 }, { n: 'Fanta', p: 40, st: 25, drink: 1 }] },
  dhaba: { letter: 'D', col: '#d9372b', board: '#a3261c', rob: false, lines: ['Garam garam khana!', 'Baitho, baitho!'], goods: [0xb9bcc0, 0xd9a05b, 0xe8e2d0, 0x8a8f96], items: [
    { n: 'Veg thali', p: 150, st: 100 }, { n: 'Aloo paratha', p: 60, st: 45 }, { n: 'Lassi', p: 50, st: 30, drink: 1 }] },
  clothes: { letter: 'C', col: '#9b59d0', board: '#6b3a99', rob: true, lines: ['Sasta laga dunga!', 'Dekho, dekho!'], goods: [0xd95f4b, 0x3c8dbc, 0x5aa55a, 0xc060a0, 0xf2c94c], items: [
    { n: 'Cap', p: 250, inv: true }, { n: 'Sunglasses', p: 200, inv: true }] },
  mobile: { letter: 'G', col: '#2f7fd8', board: '#1f5aa0', rob: true, lines: ['Original hai, bhaiya!', 'Warranty milegi!'], goods: [0x26282c, 0xf4f4f4, 0x3c8dbc, 0x2b2f35], items: [
    { n: 'Phone charger', p: 350, inv: true }, { n: 'Earphones', p: 200, inv: true }] },
  sweet: { letter: 'S', col: '#e85d9a', board: '#b23c73', rob: true, lines: ['Taaza mithai!', 'Garam jalebi!'], goods: [0xf2c94c, 0xe87f3a, 0xf4f4f4, 0xe85d9a], items: [
    { n: 'Jalebi', p: 50, st: 35 }, { n: 'Samosa', p: 20, st: 20 }, { n: 'Kaju barfi', p: 180, st: 60 }] },
  chemist: { letter: '+', col: '#2fae5f', board: '#1f7d43', rob: false, lines: ['Kya takleef hai?', 'Parchi hai?'], goods: [0xf4f4f4, 0x2fae5f, 0xc8322b, 0xe8e2d0], items: [
    { n: 'ORS packet', p: 22, st: 35 }, { n: 'Glucose-D', p: 55, st: 60 }, { n: 'Crocin strip', p: 30, inv: true }, { n: 'Band-aid', p: 10, inv: true }] }
};

// ['cp', r, angle, type, name, out]   a bay carved into a Connaught Place block (r says which block face; out = +1 outer face, -1 inner;
//                                      cpSectorMid(i) = middle of the block between radial i and i + 1, see CP_RADIALS)
// ['old', side, z, type, name]        a walk-in shop under an old-city market building (the building segment containing z)
// ['stall', side, z, type, name]      a walk-in shop that replaces one 5 m stall building in the Janpath row
//                                      (side +1 = east row, -1 = west row; z is the slot start, 190 + 5k)
const SHOP_DEFS = [
  ['cp', CP_BLOCKS[0].r1 + 4.5, cpSectorMid(0), 'paan', 'Sharma Paan Bhandar', 1],
  ['cp', CP_BLOCKS[0].r0 - 4.5, cpSectorMid(2), 'dhaba', 'Rajdhani Dhaba', -1],
  ['cp', CP_BLOCKS[1].r1 + 4.5, cpSectorMid(3), 'clothes', 'Fashion Corner', 1],
  ['cp', CP_BLOCKS[1].r0 - 4.5, cpSectorMid(4), 'mobile', 'Palika Mobile Zone', -1],
  ['cp', CP_BLOCKS[0].r1 + 4.5, cpSectorMid(4), 'sweet', 'Chhote Lal Mithaiwala', 1],
  ['cp', CP_BLOCKS[1].r1 + 4.5, cpSectorMid(1), 'chemist', 'Gupta Medical Hall', 1],
  ['stall', 1, 235, 'paan', 'Rinku Cold Drinks & Paan'],
  ['stall', 1, 275, 'dhaba', 'Janpath Chaat Dhaba'],
  ['stall', 1, 310, 'mobile', 'Gadget Gali Mobiles'],
  ['stall', -1, 240, 'chemist', 'Jan Seva Medical Store'],
  ['stall', -1, 275, 'clothes', 'Tibetan Caps & Shades'],
  ['stall', -1, 345, 'sweet', 'Old Famous Jalebi Wala'],
  ['old', 1, -270, 'sweet', 'Mathura Peda Bhandar'],
  ['old', -1, -300, 'dhaba', 'Chandni Chowk Dhaba']
];
// is this stall slot given over to a walk-in shop? (used by the Janpath loop in 06-world.js)
function isShopSlot(side, z) { return SHOP_DEFS.some((d) => d[0] === 'stall' && d[1] === side && d[2] === z); }
