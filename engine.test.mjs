import test from "node:test";
import assert from "node:assert/strict";
import {initial,valid,variants,svg,parseDesign,cross} from "./engine.mjs";
test("deterministic rendering",()=>{assert.equal(svg(initial),svg({...initial}));assert.notEqual(svg(initial),svg({...initial,seed:18}));});
test("bounded and deterministic variants",()=>{for(const count of [3,16])for(const twist of [0,90])for(const scale of [.5,1.3]){const d={...initial,count,twist,scale};const a=variants(d);assert.equal(a.length,4);assert.deepEqual(a,variants(d));assert.ok(a.every(valid));assert.deepEqual(d,{...initial,count,twist,scale});}});
test("reject invalid DNA",()=>{for(const d of [null,{}, {...initial,shape:'<script>'},{...initial,palette:9},{...initial,seed:NaN},{...initial,count:3.5}]){assert.equal(valid(d),false);assert.throws(()=>svg(d));assert.throws(()=>variants(d));}});
test("all shapes produce SVG",()=>{for(const shape of ["organic","geometric","flow"]){const s=svg({...initial,shape});assert.match(s,/^<svg /);assert.match(s,/<\/svg>$/);assert.doesNotMatch(s,/<script/);}});

test("DNA round trip and unknown fields stripped",()=>{const d=parseDesign(JSON.stringify({dna:{...initial,extra:"ignore"},generation:3}));assert.deepEqual(d,{dna:initial,generation:3});assert.equal(svg(d.dna),svg(initial));});
test("DNA import rejects malformed, oversized and invalid generations",()=>{for(const value of ["{"," ".repeat(16385),JSON.stringify({dna:initial,generation:-1}),JSON.stringify({dna:initial,generation:1000001}),JSON.stringify({dna:{...initial,shape:"<script>"},generation:0})])assert.throws(()=>parseDesign(value));});
test("crossover is deterministic and inherits both parents",()=>{const b={...initial,seed:99,count:16,shape:"flow",palette:2,twist:90,scale:1.3};const kids=cross(initial,b);assert.deepEqual(kids,cross(initial,b));assert.equal(kids.length,4);assert.ok(kids.every(valid));assert.equal(kids[0].count,initial.count);assert.equal(kids[0].palette,b.palette);assert.equal(kids[3].shape,b.shape);assert.equal(kids[0].scale,1.15);assert.throws(()=>cross(initial,{}));});
