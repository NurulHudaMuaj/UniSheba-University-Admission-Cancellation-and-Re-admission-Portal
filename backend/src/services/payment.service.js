let cachedToken=null;
let tokenExpiresAt=0;

function configuration(){
 const required=['BKASH_APP_KEY','BKASH_APP_SECRET','BKASH_USERNAME','BKASH_PASSWORD'];
 const missing=required.filter(key=>!process.env[key]);
 if(missing.length)throw Object.assign(new Error('bKash checkout is not configured. Add the merchant sandbox credentials to .env.'),{status:503});
 const base=(process.env.BKASH_BASE_URL||'https://tokenized.sandbox.bka.sh/v1.2.0-beta').replace(/\/$/,'');
 return {base,appKey:process.env.BKASH_APP_KEY,appSecret:process.env.BKASH_APP_SECRET,username:process.env.BKASH_USERNAME,password:process.env.BKASH_PASSWORD};
}

async function request(url,options){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(30000)});
 const body=await response.json().catch(()=>({}));
 if(!response.ok||body.statusCode&&body.statusCode!=='0000')throw Object.assign(new Error(body.statusMessage||body.errorMessage||'bKash could not process this request.'),{status:502,providerCode:body.statusCode});
 return body;
}

async function getToken(){
 const cfg=configuration();
 if(cachedToken&&Date.now()<tokenExpiresAt)return {token:cachedToken,cfg};
 const data=await request(cfg.base+'/tokenized/checkout/token/grant',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',username:cfg.username,password:cfg.password,'X-App-Key':cfg.appKey},body:JSON.stringify({app_key:cfg.appKey,app_secret:cfg.appSecret})});
 if(!data.id_token)throw Object.assign(new Error('bKash did not return an authorization token.'),{status:502});
 cachedToken=data.id_token;tokenExpiresAt=Date.now()+Math.max(60,Number(data.expires_in||3600)-60)*1000;
 return {token:cachedToken,cfg};
}

export async function createBkashPayment({amount,invoice,payerReference,callbackURL}){
 const {token,cfg}=await getToken();
 return request(cfg.base+'/tokenized/checkout/create',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',Authorization:token,'X-App-Key':cfg.appKey},body:JSON.stringify({mode:'0011',payerReference:String(payerReference||invoice).slice(0,50),callbackURL,amount:Number(amount).toFixed(2),currency:'BDT',intent:'sale',merchantInvoiceNumber:String(invoice).slice(0,50)})});
}

export async function verifyBkashPayment(paymentID){
 const {token,cfg}=await getToken();
 let executed;
 try{executed=await request(cfg.base+'/tokenized/checkout/execute',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',Authorization:token,'X-App-Key':cfg.appKey},body:JSON.stringify({paymentID})})}
 catch(error){if(error.providerCode!=='2062')throw error}
 if(executed?.transactionStatus==='Completed')return executed;
 return request(cfg.base+'/tokenized/checkout/payment/status',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',Authorization:token,'X-App-Key':cfg.appKey},body:JSON.stringify({paymentID})});
}
