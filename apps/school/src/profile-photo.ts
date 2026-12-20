/** Validate the actual file type before accepting an inline avatar.
 * The portal also crops and re-encodes uploads to strip metadata and limit size.
 */
export function isProfileImage(value:string){
  const match=/^data:image\/(png|jpeg|jpg|webp);base64,([a-z0-9+/]+={0,2})$/i.exec(value);
  if(!match?.[1]||!match[2]||match[2].length%4!==0)return false;
  const image=Buffer.from(match[2],'base64');
  if(image.length<32||image.length>1_000_000)return false;
  switch(match[1].toLowerCase()){
    case 'png':return image.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))&&image.toString('ascii',12,16)==='IHDR'
      &&image.subarray(-8).equals(Buffer.from('49454e44ae426082','hex'));
    case 'webp':return image.toString('ascii',0,4)==='RIFF'&&image.toString('ascii',8,15)==='WEBPVP8'
      &&image.readUInt32LE(4)===image.length-8;
    default:return image.readUIntBE(0,3)===0xffd8ff&&image.readUInt16BE(image.length-2)===0xffd9;
  }
}
