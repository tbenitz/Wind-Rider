// Optional developer checks. Run with Node 22.7+ from the repository root:
// node --test tests/physics.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {ai, createCar, defaults, sails, spec, step, vehicles, windAt} from '../src/sim.js'
import {bank, bearing, clamp, distance, fresh, makeRun, preset, setup, tick, wrap} from '../src/rules.js'

const salt = {height: () => 0, surface: () => 'Salt', obstacles: []}
const fixed = {...defaults, dir: 90, gust: 0, turb: 0, aux: false}
const near = (a,b,tol=1e-8) => assert.ok(Math.abs(a-b) <= tol, `${a} differs from expected ${b}`)

function run({settings={},gear={},control=()=>({}),seconds=20,hz=60}={}) {
  const s = {...defaults,...settings}
  const car = createCar(gear,s)
  for(let i=0;i<Math.round(seconds*hz);i++) {
    step(car,control(i/hz,car),1/hz,i/hz,s,salt)
  }
  for(const key of ['x','y','z','speed','trim','roll','pitch','forward','side','lift','drag','risk']) {
    assert.ok(Number.isFinite(car[key]),`Non-finite ${key}`)
  }
  return car
}

test('Calm air supplies no thrust. Walking assist is optional and limited to easy presets',()=>{
  const control = () => ({go:true})
  assert.equal(run({settings:{wind:0}}).travel,0)
  assert.equal(run({settings:{wind:0,aux:false},control}).travel,0)
  for(const difficulty of [2,3]) assert.equal(run({settings:{wind:0,difficulty},control}).travel,0)
  const assisted = run({settings:{wind:0},control})
  assert.ok(assisted.speed>0 && assisted.speed<6.2)
})

test('Apparent flow subtracts velocity. Doubling free-stream speed quadruples unsaturated sail force',()=>{
  const sample = wind => run({settings:{...fixed,wind},seconds:1/60})
  const low = sample(4), high = sample(8)
  assert.ok(low.lift>0 && low.drag>0)
  near(high.lift/low.lift,4)
  near(high.drag/low.drag,4)
  const c = createCar({},fixed)
  c.vx=2
  c.vz=-7
  step(c,{},1/60,0,fixed,salt)
  near(c.apparent.x,12)
  near(c.apparent.z,7)
  near(c.apparent.speed,Math.hypot(12,7))
})

test('Wind is repeatable, varies in space and time, and has an obstacle wake',()=>{
  const at = (x,t) => windAt(x,0,t,defaults,salt)
  assert.deepEqual(at(20,4),at(20,4))
  assert.notEqual(at(20,4).speed,at(290,4).speed)
  assert.notEqual(at(20,4).speed,at(20,15).speed)
  const sheltered = {...salt,obstacles:[{x:0,z:0,r:14,height:10}]}
  assert.ok(windAt(20,0,0,fixed,sheltered).speed<fixed.wind*.55)
  near(windAt(-20,0,0,fixed,sheltered).speed,fixed.wind)
})

test('Breeze launches from wind alone. Fixed-step integration converges across 30–120 Hz',()=>{
  const result = run({settings:{aux:false}})
  assert.ok(result.speed>28 && result.z< -350 && result.auxiliary===0)
  for(const hz of [30,120]) near(run({hz}).speed,result.speed,.25)
  assert.ok(run({settings:{...fixed,dir:180}}).z>=0,'Cannot sail straight into the wind')
})

test('Trimming, reefing, steering and emergency braking change the trajectory or force',()=>{
  const coast = run()
  const manual = run({control:t=>({trim:t<.5?.45:0})})
  assert.equal(manual.auto,false)
  assert.ok(manual.speed<coast.speed)
  assert.ok(run({control:t=>({reef:t>11})}).risk<coast.risk*.75)
  assert.ok(run({control:t=>({hand:t>13})}).speed<.01)
  for(const direction of [1,-1]) {
    const turn=run({control:t=>({steer:t>17?direction:0})})
    assert.ok(turn.h*direction>.4)
  }
})

test('Rig geometry, ballast, cargo and tire choice change performance',()=>{
  assert.ok(spec({mast:1.25}).ce>spec().ce)
  assert.ok(spec({track:1.2}).rollI>spec().rollI)
  near(spec({},{cargo:115}).mass,spec().mass+115)
  assert.ok(run({gear:{ballast:120},seconds:6}).speed<run({seconds:6}).speed)
  assert.ok(run({settings:{surface:'Loose sand'}}).speed<run().speed)
  const ice = {surface:'Ice'}
  assert.ok(run({settings:ice,gear:{tires:'Runners'}}).speed>run({settings:ice}).speed)
  const overload = run({settings:{...fixed,wind:24,difficulty:3},control:()=>({trim:-1}),seconds:10})
  assert.equal(overload.tipped,true)
})

test('Suspension follows rock corrugations while a ramp launch gives true airtime',()=>{
  const rock = {...salt,height:(_,z)=>.035*Math.sin(z*1.6),surface:()=>'Rock'}
  const c=createCar({},defaults)
  c.vz=-20
  let travel=0
  for(let i=0;i<300;i++) {
    step(c,{},1/60,i/60,defaults,rock)
    travel=Math.max(travel,c.droop)
    assert.ok(c.grounded,'The wheels must follow small corrugations')
  }
  assert.ok(travel>.025)
  const jump=createCar({},defaults)
  jump.grounded=false
  jump.vy=6
  let peak=0
  for(let i=0;i<120;i++) {
    step(jump,{},1/60,i/60,defaults,salt)
    peak=Math.max(peak,jump.y)
  }
  near(peak,6*6/(2*defaults.gravity),.07)
  assert.ok(jump.grounded && jump.y===0)
})

test('All standard chassis and rig presets produce finite forces',()=>{
  assert.ok(vehicles.length>=15 && sails.length>=20)
  for(const [i] of vehicles.entries()) assert.ok(run({gear:preset(i),seconds:2}).travel>0)
  for(const [sail] of sails.entries()) assert.ok(run({gear:{sail},seconds:2}).travel>0)
})

test('A bot tacks to reach a directly upwind objective without auxiliary power',()=>{
  const s = {...fixed,dir:180}
  const c = createCar({},s), target={x:0,z:-225,r:18}
  let cross=0, changedSides=false
  for(let i=0;i<90*60 && distance(c,target)>target.r;i++) {
    const input=ai(c,3,target,[c],i/60,s,salt)
    step(c,input,1/60,i/60,s,salt)
    assert.equal(c.auxiliary,0)
    cross=Math.max(cross,Math.abs(c.x))
    if(cross>20 && c.x*c.vx<0) changedSides=true
  }
  assert.ok(changedSides && distance(c,target)<=target.r)
})

test('The entire five-vehicle Grand Prix completes and banks real results once',t=>{
  const profile = fresh()
  profile.aux=false
  const s=setup(profile,0,0), race=makeRun(profile,0,s,salt,preset(0))
  const driver=race.cars[0]
  // Let the AI fleet leave first. The player only steers and releases the brake.
  for(let i=0;i<130*60 && !race.done;i++) {
    const target=race.gates[driver.gate]
    const headingError=wrap(bearing(driver,target)-driver.h)
    const steer=clamp((headingError-.22*driver.yawRate)*2.6,-1,1)
    tick(race,{steer,hand:i<20*60},1/60)
  }
  assert.ok(race.done && !race.failed)
  assert.equal(race.cars.length,5)
  assert.equal(race.gates.length,8)
  assert.equal(new Set(race.results).size,5)
  for(const c of race.cars) {
    assert.equal(c.gate,race.gates.length)
    assert.ok(c.finish>0 && c.travel>1600)
  }
  bank(race,profile,true)
  bank(race,profile,true)
  assert.equal(profile.records.runs,1)
  near(profile.records.peak,race.peak)
  near(profile.records.best['0-0-0'],driver.finish)
  t.diagnostic('Finish times in seconds (player starts 20 s late) '+race.cars.map(c=>c.finish.toFixed(2)).join(', '))
})
