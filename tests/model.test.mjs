import test from "node:test";
import assert from "node:assert/strict";
import {normalizeQuery,findProducts,getLatestResponse,mockTickets,decodeTickets,validateContact,hasErrors,trimContact} from "../src/model.mjs";

test("search is case-insensitive and trims whitespace",()=>assert.equal(normalizeQuery(" Mouse "),"mouse"));
test("search filters the correct fixture records",()=>assert.deepEqual(findProducts("mouse").map(p=>p.name),["Wireless mouse","Precision mouse"]));
test("unknown search returns no records",()=>assert.deepEqual(findProducts("not-real"),[]));
test("latest search request is allowed to render",()=>assert.equal(getLatestResponse(4,4),true));
test("older search reply must not render",()=>assert.equal(getLatestResponse(4,3),false));
test("HTTP 503 may resolve but decoder rejects it",async()=>{const response=await mockTickets(true,0);assert.equal(response.status,503);await assert.rejects(()=>decodeTickets(response),/503/);});
test("success response yields all three tickets",async()=>assert.equal((await decodeTickets(await mockTickets(false,0))).length,3));
test("invalid successful payload is rejected",async()=>await assert.rejects(()=>decodeTickets({ok:true,json:async()=>({tickets:null})}),/Unexpected/));
test("empty contact form has three field errors",()=>assert.deepEqual(Object.keys(validateContact({name:"",email:"",message:""})),["name","email","message"]));
test("whitespace-only fields and malformed email are rejected",()=>assert.equal(hasErrors(validateContact({name:"  ",email:"jamie@domain",message:"     "})),true));
test("valid contact form accepts normalized values",()=>assert.equal(hasErrors(validateContact({name:" Jamie Cole ",email:" jamie@example.test ",message:"  Please review the checkout.  "})),false));
test("contact normalizer trims fields",()=>assert.deepEqual(trimContact({name:" Jamie Cole ",email:"x@example.test ",message:"  Help me please  "}),{name:"Jamie Cole",email:"x@example.test",message:"Help me please"}));
