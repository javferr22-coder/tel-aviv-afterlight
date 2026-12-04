import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { expect, it } from "vitest";

function game() {
  const html = readFileSync("public/game/index.html", "utf8");
  const patch = html.match(/<script>\s*\/\/ ==== v17 patch:[\s\S]*?<\/script>/)?.[0];
  if (!patch) throw new Error("Missing gym and police patch");
  const ctx = createContext({});
  runInContext(`
    var window=globalThis, R=()=>.3, wanted=0, wt=0, dead=0, paused=0;
    var CH={on:0}, Z={}, P={x:0,z:0,hp:100,cash:5000,dm:1,st:100,car:null}, cars=[], cops=[], bl=[];
    var CT=Array.from({length:10},()=>['Vehicle','color',38,1]), KC={}, KL={}, PROP={}, SZ=110;
    var sin=Math.sin, cos=Math.cos, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    var stars=()=>Math.min(5,wanted|0), col=()=>0, splash=()=>0, say=()=>0, siren=()=>0;
    var endCh=()=>{CH.on=0;wanted=0;cops=[];cars=[]}, chaseCar=()=>0, ai=()=>0, chase=()=>0;
    var pcar=(ty,c,extra)=>{const car=Object.assign({x:30,z:0,hp:120,v:0,ch:1,ty,c},extra);cars.push(car);return car};
    var busted=()=>{endCh();wanted=0;P.cash-=500}, spawnSwat=()=>0;
    var shop=()=>0, act=()=>0, leave=()=>{Z.in=null}, walk=()=>0, swap=()=>{P.dm=1}, go=()=>{P.dm=1;delete P.gymFactor;Z.cont=0};
    var save=null, ld=()=>save, sv=()=>{save={z:zx()}}, gain=()=>0, pay=n=>P.cash>=n?(P.cash-=n,1):0;
    var closeM=()=>{paused=0}, M={className:'',style:{cssText:''},innerHTML:''};
    var zx=()=>({}), upd=dt=>{wt-=dt;if(wt<=0)wanted-=dt/26}, hud=()=>0, drawIn=()=>0, drawCar=()=>0, phone=()=>0, ins=()=>0;
    var performance={now:()=>0};
  `, ctx);
  runInContext(patch.replace(/^<script>|<\/script>$/g, ""), ctx);
  return (code: string) => runInContext(code, ctx) as unknown;
}

it("makes every force less accurate farther away", () => {
  const run = game();
  for (const force of ["{}", "{sw:1}", "{army:1}", "{en:1}", "{air:1}"]) {
    const near = run(`forceAccuracy(${force},5)`);
    const far = run(`forceAccuracy(${force},50)`);
    expect(Number(far)).toBeLessThan(Number(near));
  }
});

it("keeps special forces and military more accurate than regular cops", () => {
  const run = game();
  for (const distance of [5, 20, 50]) {
    expect(Number(run(`forceAccuracy({sw:1},${distance})`))).toBeGreaterThan(Number(run(`forceAccuracy({},${distance})`)));
    expect(Number(run(`forceAccuracy({army:1},${distance})`))).toBeGreaterThan(Number(run(`forceAccuracy({sw:1},${distance})`)));
  }
});

it("retains all five stars after chase completion and during the cooldown", () => {
  const run = game();
  run("wanted=5.5;CH.on=1;endCh('escaped');upd(20)");
  expect(run("stars()")).toBe(5);
  expect(run("CH.on")).toBe(0);
});

it("distance escape ends the chase without dropping its two stars", () => {
  const run = game();
  run("wanted=2.5;CH.on=1;CH.t=4;CH.army=0;CH.ph=0;cars=[{x:1000,z:1000,ch:1,hp:100}];for(let i=0;i<6;i++)chase(1)");
  expect(run("CH.on")).toBe(0);
  expect(run("stars()")).toBe(2);
});

it("gaining stars never starts a chase automatically", () => {
  const run = game();
  run("wanted=5.5;chase(5);policeStopTick(.1)");
  expect(run("CH.on")).toBe(0);
  expect(run("Z.stop.lit")).toBe(0);
});

it("turns lights on before fleeing starts the pursuit", () => {
  const run = game();
  run("wanted=2.5;policeStopTick(.1);policeStopTick(.1)");
  expect(run("Z.stop.lit")).toBe(1);
  expect(run("CH.on")).toBe(0);
  run("Z.stop.t=3;P.x=-20;policeStopTick(.1)");
  expect(run("CH.on")).toBe(1);
});

it("lets a stopped player comply without a chase", () => {
  const run = game();
  run("wanted=2.5;policeStopTick(.1);policeStopTick(3.1)");
  expect(run("CH.on")).toBe(0);
  expect(run("wanted")).toBe(0);
  expect(run("P.cash")).toBe(4500);
});

it("saves earned gym strength, restores only on Continue, and caps training", () => {
  const run = game();
  run("Z.in={k:'gym'};gymTrain('strength');for(let i=0;i<10;i++){Z.workout.wait=0;act()}");
  expect(run("save.z.gym.strength")).toBe(1);
  expect(run("P.dm")).toBeCloseTo(1.03);
  run("Z.cont=1;go(0)");
  expect(run("P.dm")).toBeCloseTo(1.03);
  run("go(0)");
  expect(run("Z.gym.strength")).toBe(0);
  run("Z.in={k:'gym'};Z.gym.strength=10;gymTrain('strength')");
  expect(run("Z.workout")).toBeNull();
});