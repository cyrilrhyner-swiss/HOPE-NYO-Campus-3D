/* Exclusive optional scene sessions: restore the prior scene before another captures it. */
(function(root){'use strict';
 if(root.hopeSimulationSessions)return;
 const sessions=new Map();let switching=false;
 function register(name,session){if(!name||typeof session?.isOpen!=='function'||typeof session?.close!=='function')throw Error('Invalid simulation session');if(sessions.has(name))throw Error('Duplicate simulation session: '+name);sessions.set(name,session);return()=>sessions.delete(name);}
 function active(){return [...sessions].filter(([,s])=>s.isOpen()).map(([name])=>name);}
 function activate(name){if(!sessions.has(name))throw Error('Unknown simulation session: '+name);if(switching)throw Error('Simulation switch already in progress');switching=true;try{for(const [key,s]of sessions)if(key!==name&&s.isOpen()){s.close();if(s.isOpen())throw Error('Close '+key+' before switching');}}finally{switching=false;}}
 root.hopeSimulationSessions=Object.freeze({register,activate,active});
})(typeof window!=='undefined'?window:globalThis);
