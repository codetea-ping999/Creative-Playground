import test from "node:test";
import assert from "node:assert/strict";
import {initial,valid,variants,svg} from "./engine.mjs";
test("deterministic rendering",()=>{assert.equal(svg(initial),svg({...initial}));assert.notEqual(svg(initial),svg({...initial,seed:18}));});
test("bounded and deterministic variants",()=>{for(const count of [3,16])for(const twist of [0,90])for(const scale of [.5,1.3]){const d={...initial,count,twist,scale};const a=variants(d);assert.equal(a.length,4);assert.deepEqual(a,variants(d));assert.ok(a.every(valid));assert.deepEqual(d,{...initial,count,twist,scale});}});
test("reject invalid DNA",()=>{for(const d of [null,{}, {...initial,shape:'<script>'},{...initial,palette:9},{...initial,seed:NaN},{...initial,count:3.5}]){assert.equal(valid(d),false);assert.throws(()=>svg(d));assert.throws(()=>variants(d));}});
test("all shapes produce SVG",()=>{for(const shape of ["organic","geometric","flow"]){const s=svg({...initial,shape});assert.match(s,/^<svg /);assert.match(s,/<\/svg>$/);assert.doesNotMatch(s,/<script/);}});
