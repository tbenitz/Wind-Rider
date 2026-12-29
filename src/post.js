// Optional full-screen WebGPU pass. A failure always leaves the WebGL canvas intact.
const source=`
struct Vertex { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn screen(@builtin(vertex_index) id: u32) -> Vertex {
 let p=vec2f(f32((id<<1u)&2u),f32(id&2u));
 return Vertex(vec4f(p*2.-1.,0.,1.),vec2f(p.x,1.-p.y));
}
@group(0) @binding(0) var photo: texture_2d<f32>;
@group(0) @binding(1) var bilinear: sampler;
@group(0) @binding(2) var<uniform> lens: vec4f;
fn pixel(uv:vec2f)->vec3f{return textureSampleLevel(photo,bilinear,uv,0.).rgb;}
fn bright(v:vec3f)->f32{return dot(v,vec3f(.2126,.7152,.0722));}
@fragment fn develop(v:Vertex)->@location(0) vec4f{
 let uv=v.uv;
 let texel=1./vec2f(textureDimensions(photo));
 let off=uv-vec2f(.5,.435);
 let edge=smoothstep(.20,.65,length(off));
 let focus=mix(vec2f(.5,.435),lens.xy,.6);
 let dir=(uv-focus)*edge*lens.z*.033;
 var base=pixel(uv);
 let size=texel*vec2f(1.0+edge*lens.w*1.75);
 let u=pixel(uv+vec2f(size.x,0.));
 let d=pixel(uv-vec2f(size.x,0.));
 let w=pixel(uv+vec2f(0.,size.y));
 let e=pixel(uv-vec2f(0.,size.y));
 let mean=(u+d+w+e)*.25;
 let contrast=abs(bright(base)-bright(mean));
 base=mix(base,mean,clamp(contrast*.9+edge*lens.w*.34,0.,.38));
 var scatter=vec3f(0.);
 var motion=vec3f(0.);
 for(var i=0;i<8;i++){
   let angle=f32(i)*2.39996;
   let gap=(3.+f32(i)*2.)*texel;
   let tap=pixel(uv+gap*vec2f(cos(angle),sin(angle)));
   scatter+=tap*smoothstep(.82,1.,bright(tap));
   motion+=pixel(uv-dir*(f32(i)/7.));
 }
 let exposed=mix(base,motion*.125,edge*lens.z*.74)+scatter*.012;
 return vec4f(exposed*(1.-.07*edge*edge),1.);
}`

export class FinishPass{
 constructor(canvas){
  this.canvas=canvas
  this.out=document.createElement('canvas')
  this.out.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none'
  canvas.after(this.out)
 }
 async prepare(){
  if(this.started||!navigator.gpu)return
  this.started=true
  try{
   const adapter=await navigator.gpu.requestAdapter()
   if(!adapter||adapter.isFallbackAdapter||adapter.info?.isFallbackAdapter||adapter.info?.architecture==="swiftshader")return
   const device=await adapter.requestDevice()
   this.device=device
   device.lost.then(()=>this.stop())
   device.onuncapturederror=()=>this.stop()
   const ctx=this.out.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
   ctx.configure({device,format,alphaMode:'opaque'})
   this.ctx=ctx
   const module=device.createShaderModule({code:source})
   this.pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'screen'},fragment:{module,entryPoint:'develop',targets:[{format}]}})
   this.sampler=device.createSampler({magFilter:'linear',minFilter:'linear'})
   this.buffer=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
   this.ready=true
  }catch{this.stop()}
 }
 stop(){
  this.ready=false
  this.out.style.display='none'
  this.texture?.destroy()
 }
 paint(enabled,speed,turn,showroom){
  if(enabled&&!this.started)this.prepare()
  if(!enabled||!this.ready){this.out.style.display='none';return}
  const {device:d,canvas:c,out:o}=this,{width,height}=c
  try{
   if(!this.texture||width!==o.width||height!==o.height){
    o.width=width;o.height=height
    this.texture?.destroy()
    this.texture=d.createTexture({size:[width,height],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
    this.group=d.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:[
     {binding:0,resource:this.texture.createView()},{binding:1,resource:this.sampler},{binding:2,resource:{buffer:this.buffer}}]})
   }
   d.queue.copyExternalImageToTexture({source:c},{texture:this.texture},[width,height])
   d.queue.writeBuffer(this.buffer,0,new Float32Array([.5+Math.min(.33,Math.max(-.33,turn*.33)),.435,Math.min(1,Math.max(0,(speed-15)/30)),showroom?1:0]))
   const enc=d.createCommandEncoder()
   const pass=enc.beginRenderPass({colorAttachments:[{view:this.ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]})
   pass.setPipeline(this.pipeline);pass.setBindGroup(0,this.group);pass.draw(3);pass.end()
   d.queue.submit([enc.finish()])
   o.style.display='block'
  }catch{this.stop()}
 }
}
