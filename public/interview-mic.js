// Area-average each output sample across the corresponding input interval.
// The browser chooses the input sample rate, so do not assume 48 kHz.
class InterviewMic extends AudioWorkletProcessor {
  constructor(){
    super();
    this.ratio=sampleRate/16000;
    this.remaining=this.ratio;
    this.sum=0;
    this.offset=0;
    this.buffer=new DataView(new ArrayBuffer(640));
    this.enabled=true;
    this.port.onmessage=({data})=>{
      this.enabled=data;
      this.offset=0;
      this.sum=0;
      this.remaining=this.ratio;
    };
  }

  process(inputs){
    const channel=inputs[0]?.[0];
    if(!channel||!this.enabled)return true;
    for(const sample of channel){
      let weight=1;
      while(weight>0){
        const used=Math.min(weight,this.remaining);
        this.sum+=sample*used;
        this.remaining-=used;
        weight-=used;
        if(this.remaining>1e-8)continue;
        const value=Math.max(-1,Math.min(1,this.sum/this.ratio));
        this.buffer.setInt16(this.offset,value<0?value*32768:value*32767,true);
        this.offset+=2;
        if(this.offset===this.buffer.byteLength){
          const pcm=this.buffer.buffer;
          this.port.postMessage(pcm,[pcm]);
          this.buffer=new DataView(new ArrayBuffer(640));
          this.offset=0;
        }
        this.sum=0;
        this.remaining=this.ratio;
      }
    }
    return true;
  }
}
registerProcessor('interview-mic',InterviewMic);
