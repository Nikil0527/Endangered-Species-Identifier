// IUCN Red List category codes mapped to display labels, badge colors, and a
// short description - sent to the client as part of the API response
export const CONSERVATION_STATUS = {
  EX: {
    label: "Extinct",
    color: "#000000",
    description: "No known individuals remaining.",
  },
  EW: {
    label: "Extinct in the Wild",
    color: "#3f3f3f",
    description: "Survives only in captivity or outside its natural range.",
  },
  CR: {
    label: "Critically Endangered",
    color: "#d32f2f",
    description: "Facing an extremely high risk of extinction in the wild.",
  },
  EN: {
    label: "Endangered",
    color: "#f57c00",
    description: "Facing a very high risk of extinction in the wild.",
  },
  VU: {
    label: "Vulnerable",
    color: "#fbc02d",
    description: "Facing a high risk of extinction in the wild.",
  },
  NT: {
    label: "Near Threatened",
    color: "#afb42b",
    description: "Likely to become endangered in the near future.",
  },
  LC: {
    label: "Least Concern",
    color: "#388e3c",
    description: "Widespread and abundant; lowest level of concern.",
  },
  DD: {
    label: "Data Deficient",
    color: "#757575",
    description: "Not enough data to assess extinction risk.",
  },
  NE: {
    label: "Not Evaluated",
    color: "#9e9e9e",
    description: "Has not yet been assessed by the IUCN Red List.",
  },
};

// lower number = more threatened - used to sort the Wiki browse tab by severity
export const SEVERITY_RANK = { EX: 0, EW: 1, CR: 2, EN: 3, VU: 4, NT: 5, LC: 6, DD: 7, NE: 8 };
