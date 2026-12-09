import { cropRegion } from "../photoGeometry";
describe("photo crop exported to the server", () => {
  it("keeps the centered landscape area at the garage aspect ratio", () => {
    expect(cropRegion(4000,3000,320,200,{zoom:1,x:0,y:0})).toEqual({originX:0,originY:250,width:4000,height:2500});
  });
  it("keeps avatar crops square, even at the corner of a portrait", () => {
    const crop=cropRegion(3000,4000,300,300,{zoom:2,x:9999,y:-9999});
    expect(crop).toEqual({originX:0,originY:2500,width:1500,height:1500});
  });
  it.each([[4000,3000],[3000,4000],[800,800],[1,1]])("never exports pixels outside a %i x %i source",(w,h)=>{
    for(const zoom of [1,1.5,3])for(const x of [-99999,0,99999])for(const y of [-99999,0,99999]){
      const crop=cropRegion(w,h,320,200,{zoom,x,y});
      expect(crop.originX).toBeGreaterThanOrEqual(0);expect(crop.originY).toBeGreaterThanOrEqual(0);
      expect(crop.originX+crop.width).toBeLessThanOrEqual(w);expect(crop.originY+crop.height).toBeLessThanOrEqual(h);
      expect(crop.width).toBeGreaterThan(0);expect(crop.height).toBeGreaterThan(0);
    }
  });
  it("rejects a damaged image size instead of passing it to the native cropper",()=>{expect(()=>cropRegion(0,200,320,200,{zoom:1,x:0,y:0})).toThrow()});
});
