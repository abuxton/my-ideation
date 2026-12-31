// Where the details of a place came from. Each has its own icon and switch.
// "bit" is how the core tells them apart. Icons are drawn from -1 to 1.
window.SOURCES = [
  { bit: 1, name: "Map", about: "OpenStreetMap",
    icon: "M0 .9C-.4 .3-.65 0-.65-.3A.65 .65 0 0 1 .65-.3C.65 0 .4 .3 0 .9ZM-.2-.3a.2 .2 0 1 0 .4 0a.2 .2 0 1 0-.4 0" },
  { bit: 2, name: "Company", about: "The business's own website",
    icon: "M-.8-.2L-.6-.8H.6L.8-.2ZM-.65-.2V.8H.65V-.2M-.15 .8V.25H.3V.8" },
  { bit: 4, name: "Listings", about: "CAMRA, Just Eat and find-open.co.uk",
    icon: "M-.75-.15a.55 .55 0 1 0 1.1 0a.55 .55 0 1 0-1.1 0M.22 .27L.8 .85" },
  { bit: 8, name: "Google", about: "Seen in Google Maps",
    icon: "M.6-.5A.8 .8 0 1 0 .8 .05H.1" },
  { bit: 16, name: "Sponsors", about: "Paid to be shown",
    icon: "M-.8-.25V.25H-.4L.5 .75V-.75L-.4-.25ZM-.45 .3L-.25 .85M.8-.25V.25" },
];

// Works out which sources each place used. Its position is always from the map.
window.creditSources = (places, today) => {
  const listing = /camra|just-eat|find-open/;
  for (const p of places) {
    const checked = p.checked?.split(", ") || [];
    const own = checked.some((c) => !listing.test(c)), listed = checked.some((c) => listing.test(c));
    // Real adverts end, so drop the ones that have.
    p.advert = p.ads?.find((ad) => !ad.until || ad.until >= today);
    p.advertFrom = p.advert?.google ? 8 | 16 : 2;
    p.menuFrom = own ? 2 : 4;
    p.sources = 1 | (own ? 2 : 0) | (listed ? 4 : 0) | (p.advert?.google ? 8 | 16 : 0);
  }
};
