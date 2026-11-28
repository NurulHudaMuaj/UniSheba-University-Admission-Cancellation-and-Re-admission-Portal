const API_URL=import.meta.env.VITE_API_URL||'';
export async function api(path,options={}){const headers=new Headers(options.headers||{});if(options.body&&!(options.body instanceof FormData))headers.set('Content-Type','application/json');const response=await fetch(`${API_URL}${path}`,{...options,headers,credentials:'include'});const type=response.headers.get('content-type')||'';const body=type.includes('application/json')?await response.json():response;if(!response.ok)throw new Error(body.error||`Request failed (${response.status})`);return body}
export {API_URL};

