export const kits = {
  amaltas: {
    name: "Amaltas",
    top: "#ffb50d",
    scarf: "#ff321e",
    pack: "#075466",
    trim: "#198487",
  },
  rose: {
    name: "Rose Garden",
    top: "#ea3664",
    scarf: "#ffe187",
    pack: "#521d48",
    trim: "#9d3971",
  },
  lake: {
    name: "Sukhna",
    top: "#22c9ce",
    scarf: "#ff7631",
    pack: "#142c58",
    trim: "#316290",
  },
};
export const runners = {
  gurpreet: {
    name: "Gurpreet",
    age: 22,
    finish:"Gurpreet opens her sketchbook. One last page for the Shivaliks reflected in Sukhna.",
    place: "Sector 11",
    story:
      "Between lectures, she sketches the old shopfronts on the back of her class notes.",
  },
  aman: {
    name: "Aman",
    age: 44,
    finish:"Aman grins. His scooter rides used to end here too. Now for some sweet corn soup in 8C.",
    place: "Sector 8",
    story:
      "His first gedi was on a borrowed scooter. He still stops at the inner market for sweet corn soup.",
  },
  harjit: {
    name: "Harjit",
    age: 68,
    finish:"Harjit’s walking group has saved him a seat by the water. The chai is still hot.",
    place: "Sukhna Lake",
    story:
      "First lap at sunrise, then chai with the walking group. He knows the boatmen by name.",
  },
};
export type RunnerStyle = {
  person: keyof typeof runners;
  kit: keyof typeof kits;
};
export const defaultStyle: RunnerStyle = { person: "gurpreet", kit: "amaltas" };
