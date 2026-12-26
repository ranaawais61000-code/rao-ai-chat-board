// Approved models ki list. Dropdown aur server dono isi ko use karte hain.
// Naya model jodna ho to bas yahan ek line barhayein.
export const MODELS = [
  { id: "openai/gpt-oss-120b", label: "Smart (120B)" },
  { id: "openai/gpt-oss-20b", label: "Fast (20B)" },
];

// Pehli dafa khulne par ye model chalega
export const DEFAULT_MODEL_ID = MODELS[0].id;
