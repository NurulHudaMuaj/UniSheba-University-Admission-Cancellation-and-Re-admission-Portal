export function roles(...allowed){return(req,res,next)=>allowed.includes(req.user?.role)?next():res.status(403).json({error:'Your account is not allowed to do this.'})}
