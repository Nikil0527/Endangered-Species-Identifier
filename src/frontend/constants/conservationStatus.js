// mirrors src/server/constants/conservationStatus.js so the client can render
// badge labels/colors without waiting on another request
export const CONSERVATION_STATUS = {
  EX: { label: "Extinct", color: "#000000" },
  EW: { label: "Extinct in the Wild", color: "#3f3f3f" },
  CR: { label: "Critically Endangered", color: "#d32f2f" },
  EN: { label: "Endangered", color: "#f57c00" },
  VU: { label: "Vulnerable", color: "#fbc02d" },
  NT: { label: "Near Threatened", color: "#afb42b" },
  LC: { label: "Least Concern", color: "#388e3c" },
  DD: { label: "Data Deficient", color: "#757575" },
};
