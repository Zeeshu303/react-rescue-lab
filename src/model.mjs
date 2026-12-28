// Pure helpers shared by the interactive reproductions and regression tests.
// All data is fictional; the latency and API failures are simulated.
export const records = [
  {id:"T-001", title:"Checkout button overlap", status:"Open", owner:"Jamie", priority:"High"},
  {id:"T-002", title:"Slow inventory refresh", status:"In review", owner:"Morgan", priority:"Medium"},
  {id:"T-003", title:"Mobile navigation spacing", status:"Resolved", owner:"Alex", priority:"Low"},
];
export const products = {
  keyboard: [{name:"Mechanical keyboard", price:79}, {name:"Compact keyboard", price:49}],
  mouse: [{name:"Wireless mouse", price:29}, {name:"Precision mouse", price:39}],
};
export const normalizeQuery = (value) => String(value ?? "").trim().toLowerCase();
export function findProducts(query) {
  const normalized = normalizeQuery(query);
  return Object.values(products).flat().filter(p => p.name.toLowerCase().includes(normalized));
}
export function getLatestResponse(currentId, responseId) {
  return currentId === responseId;
}
export async function mockTickets(shouldFail, delay = 450) {
  await new Promise(resolve => setTimeout(resolve, delay));
  // A response can resolve successfully at the transport level and still
  // have a non-2xx HTTP status. The fixed handler inspects .ok explicitly.
  return shouldFail
    ? {ok:false, status:503, json:async()=>({message:"Service temporarily unavailable"})}
    : {ok:true, status:200, json:async()=>({tickets:records})};
}
export async function decodeTickets(response) {
  if (!response.ok) throw Error("Service unavailable (" + response.status + "). Please retry.");
  const body = await response.json();
  if (!Array.isArray(body.tickets)) throw Error("Unexpected response format. Please retry.");
  return body.tickets;
}
export function validateContact(values) {
  const errors = {};
  if (String(values.name ?? "").trim().length < 2) errors.name = "Enter your name (at least 2 characters).";
  const email = String(values.email ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
  const message = String(values.message ?? "").trim();
  if (message.length < 10) errors.message = "Please add at least 10 characters.";
  return errors;
}
export const hasErrors = errors => Object.keys(errors).length > 0;
export const trimContact = values => Object.fromEntries(Object.entries(values).map(([key,value])=>[key,String(value ?? "").trim()]));
