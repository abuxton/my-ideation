// Made-up places around a made-up crossroads. East and north are metres from
// the middle of it. Times are "opens-closes"; leave them out if there are none.
window.KINDS = [
  { name: "Food", colour: "#ff6a3d" },
  { name: "Coffee", colour: "#ffc21a" },
  { name: "Shops", colour: "#ff4fa8" },
  { name: "Culture", colour: "#b07cff" },
  { name: "Parks", colour: "#4be36a" },
  { name: "Transport", colour: "#35bdff" },
  { name: "Everyday", colour: "#2fe6cf" },
];

window.PLACES = [
  // North street, straight ahead
  { name: "Noodle Bar", kind: 0, what: "Noodles", east: -9, north: 38, times: "11:30-22:00",
    ad: "Half-price dumplings before 19:00",
    menu: [["Miso ramen", "£11.50"], ["Chilli beef udon", "£12.00"], ["Pork dumplings", "£6.50"], ["Pickled cucumber", "£3.50"]] },
  { name: "Corner Cafe", kind: 1, what: "Cafe", east: 9, north: 30, times: "07:30-17:00",
    menu: [["Flat white", "£3.40"], ["Filter coffee", "£2.80"], ["Cheese toastie", "£6.20"], ["Carrot cake", "£3.90"]] },
  { name: "Pharmacy", kind: 6, what: "Pharmacy", east: 9, north: 62, times: "09:00-18:00" },
  { name: "Lanternfish", kind: 0, what: "Seafood", east: -9, north: 92, times: "17:00-23:30",
    menu: [["Grilled mackerel", "£14.00"], ["Mussels and bread", "£13.50"], ["Fish stew", "£16.00"], ["Lemon tart", "£6.00"]] },
  { name: "Page & Spine", kind: 2, what: "Bookshop", east: 9, north: 140, times: "10:00-18:30" },
  { name: "Regal Cinema", kind: 3, what: "Cinema", east: -9, north: 215, times: "12:00-00:30",
    ad: "Two seats for £10 tonight" },
  { name: "Tram stop", kind: 5, what: "Trams to the centre", east: 4, north: 290 },
  // East street
  { name: "Taqueria Sol", kind: 0, what: "Tacos", east: 44, north: -9, times: "12:00-22:30",
    menu: [["Fish taco", "£4.50"], ["Mushroom taco", "£4.00"], ["Corn and lime", "£3.80"], ["Hibiscus water", "£2.90"]] },
  { name: "Late Shop", kind: 6, what: "Groceries", east: 70, north: 9, times: "06:00-01:00" },
  { name: "Vinyl Cellar", kind: 2, what: "Records", east: 118, north: -9, times: "11:00-19:00", ad: "New arrivals every Friday" },
  { name: "Roastery", kind: 1, what: "Coffee roaster", east: 160, north: 9, times: "08:00-16:00",
    menu: [["Espresso", "£2.60"], ["Cold brew", "£3.80"], ["Cardamom bun", "£3.60"]] },
  { name: "Print Studio", kind: 3, what: "Gallery", east: 260, north: -9, times: "10:00-17:00" },
  // South street
  { name: "Pizzeria Uno Due", kind: 0, what: "Pizza", east: 9, north: -46, times: "12:00-23:00",
    menu: [["Margherita", "£9.50"], ["Anchovy and caper", "£11.00"], ["Potato and rosemary", "£10.50"], ["Tiramisu", "£5.50"]] },
  { name: "Bike Works", kind: 2, what: "Bike repairs", east: -9, north: -75, times: "09:00-17:30" },
  { name: "Post office", kind: 6, what: "Post office", east: 9, north: -130, times: "09:00-17:30" },
  { name: "Bus station", kind: 5, what: "Buses", east: -9, north: -310 },
  // West street
  { name: "The Anchor", kind: 0, what: "Pub", east: -52, north: 9, times: "12:00-23:00",
    menu: [["Pint of bitter", "£4.80"], ["Pie and mash", "£13.00"], ["Ploughman's", "£10.50"], ["Sticky toffee", "£6.50"]] },
  { name: "Greenhouse", kind: 2, what: "Plants", east: -96, north: -9, times: "09:30-18:00" },
  { name: "Little Theatre", kind: 3, what: "Theatre", east: -230, north: 9, times: "18:00-22:30" },
  // Behind the streets, out to the horizon
  { name: "City Museum", kind: 3, what: "Museum", east: -310, north: 850, times: "10:00-17:00" },
  { name: "Hill Park", kind: 4, what: "Park", east: 420, north: 1130, tall: 0 },
  { name: "Central Station", kind: 5, what: "Trains", east: 60, north: 1980 },
  { name: "Rooftop Kitchen", kind: 0, what: "Grill", east: 170, north: 690, times: "17:00-00:00",
    menu: [["Lamb skewers", "£12.50"], ["Charred leeks", "£7.00"], ["Flatbread", "£3.00"]] },
  { name: "Botanic Garden", kind: 4, what: "Garden", east: 1250, north: 260, times: "09:00-18:00" },
  { name: "Harbour Ferry", kind: 5, what: "Ferries", east: 980, north: -720, times: "06:30-21:00" },
  { name: "Lido", kind: 4, what: "Outdoor pool", east: -760, north: -380, times: "07:00-20:00" },
  { name: "Observatory", kind: 3, what: "Stargazing", east: -1420, north: 640, times: "19:00-01:00" },
  { name: "Night Market", kind: 0, what: "Food stalls", east: 210, north: -940, times: "18:00-02:00",
    menu: [["Bao", "£5.00"], ["Jerk chicken", "£9.00"], ["Churros", "£4.50"]] },
];
