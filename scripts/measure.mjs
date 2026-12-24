import {analyze,rate} from "../apps/web/audio/dsp.ts"
import {performance} from "node:perf_hooks"
import {arch,platform} from "node:os"
// Reproducible DSP-only benchmark. No files or device input.
const pcm=Float32Array.from({length:rate*30},(_,i)=>{
 const t=i/rate
 return t%3>2.5?0:.25*Math.sin(2*Math.PI*(120*t+4*t*t))
})
const timings=[]
for(let i=0;i<21;i++){
 const start=performance.now()
 const result=analyze(pcm)
 if(!result.stats||!result.spectrum)throw Error("Unexpected abstention")
 if(i)timings.push(performance.now()-start)
}
timings.sort((a,b)=>a-b)
console.log({platform:platform(),architecture:arch(),node:process.version,iterations:timings.length,medianMs:Math.round((timings[9]+timings[10])/2),p95Ms:Math.round(timings[18])})
