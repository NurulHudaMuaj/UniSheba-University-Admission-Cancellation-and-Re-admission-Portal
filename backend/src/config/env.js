import 'dotenv/config';

export function assertEnvironment(){
 if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32||process.env.JWT_SECRET.startsWith('replace-with-')){
  console.error('Set a private JWT_SECRET (32+ characters) in the project .env file.');
  process.exit(1);
 }
}
