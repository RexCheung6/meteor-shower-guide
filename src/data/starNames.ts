/** HR identifiers from the Yale Bright Star Catalogue. Proper names are presentation only. */
export const starNames: Record<number, [string, string]> = {
  21: ["王良一", "Caph"],
  168: ["王良四", "Schedar"],
  264: ["策", "Gamma Cas"],
  403: ["阁道三", "Ruchbah"],
  424: ["北极星", "Polaris"],
  472: ["水委一", "Achernar"],
  542: ["阁道二", "Segin"],
  1165: ["昴宿六", "Alcyone"],
  1457: ["毕宿五", "Aldebaran"],
  1708: ["五车二", "Capella"],
  1713: ["参宿七", "Rigel"],
  1790: ["参宿五", "Bellatrix"],
  1852: ["参宿三", "Mintaka"],
  1903: ["参宿二", "Alnilam"],
  1948: ["参宿一", "Alnitak"],
  2004: ["参宿六", "Saiph"],
  2061: ["参宿四", "Betelgeuse"],
  2326: ["老人星", "Canopus"],
  2491: ["天狼星", "Sirius"],
  2943: ["南河三", "Procyon"],
  2990: ["北河三", "Pollux"],
  3982: ["轩辕十四", "Regulus"],
  4295: ["天璇", "Merak"],
  4301: ["天枢", "Dubhe"],
  4554: ["天玑", "Phecda"],
  4656: ["十字架四", "Imai"],
  4660: ["天权", "Megrez"],
  4730: ["十字架二", "Acrux"],
  4763: ["十字架一", "Gacrux"],
  4853: ["十字架三", "Mimosa"],
  4905: ["玉衡", "Alioth"],
  5054: ["开阳", "Mizar"],
  5056: ["角宿一", "Spica"],
  5191: ["摇光", "Alkaid"],
  5267: ["马腹一", "Hadar"],
  5340: ["大角星", "Arcturus"],
  5459: ["南门二", "Alpha Centauri"],
  6134: ["心宿二", "Antares"],
  7001: ["织女星", "Vega"],
  7557: ["牛郎星", "Altair"],
  7924: ["天津四", "Deneb"],
  8728: ["北落师门", "Fomalhaut"]
};

export const asterisms = [
  [4301, 4295, 4554, 4660, 4301],
  [4660, 4905, 5054, 5191], // Big Dipper
  [21, 168, 264, 403, 542], // Cassiopeia
  [4763, 4730],
  [4656, 4853],
  [5459, 5267], // Southern Cross and pointers
  [7001, 7557, 7924, 7001], // Summer Triangle
  [2061, 1790, 1852, 1903, 1948, 2061],
  [1852, 1713, 2004, 1948], // Orion
  [2061, 2491, 2943, 2061] // Winter Triangle
];
