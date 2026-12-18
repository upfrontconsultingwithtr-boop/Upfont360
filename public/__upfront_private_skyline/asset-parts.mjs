export async function loadChunkedAsset(baseUrl,count){
 const parts=await Promise.all(Array.from({length:count},(_,i)=>fetch(`${baseUrl}.part-${String(i+1).padStart(3,'0')}`).then(response=>{
  if(!response.ok)throw new Error(`Asset part ${i+1} failed to load (${response.status})`)
  return response.arrayBuffer()
 })))
 const type=baseUrl.toLowerCase().endsWith('.png')?'image/png':'application/octet-stream'\n return URL.createObjectURL(new Blob(parts,{type}))
}
