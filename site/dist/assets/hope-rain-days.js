/* Daily tank balance for illustrative campus scenarios; no weather data is fetched. */
(function(root){'use strict';
const IDS=['RT01','RT02','RT03'];
function finite(value,lo,hi,label){if(typeof value!=='number'||!Number.isFinite(value)||value<lo||value>hi)throw Error(label+' is outside its allowed range.');return value;}
function calculate(input){
 if(!input||typeof input!=='object')throw Error('Complete the water scenario.');
 const runoff=finite(input.runoff,0,1,'Runoff'),rain=input.rainDays;
 if(!Array.isArray(rain)||rain.length!==7)throw Error('Use exactly seven rainfall days.');
 const rainfall=rain.map((v,i)=>finite(v,0,250,'Day '+(i+1)+' rainfall'));
 const tanks=IDS.map(id=>{const t=input.tanks?.[id];if(!t)throw Error('Missing '+id+' settings.');return {id,capacity:finite(t.capacity,100,100000,id+' capacity'),area:finite(t.area,0,100000,id+' area'),initialPercent:finite(t.initialPercent,0,100,id+' initial level'),dailyUse:finite(t.dailyUse,0,50000,id+' daily use')};});
 const totals={inflow:0,excess:0,supplied:0,unmet:0,requested:0,initial:0,stored:0};
 for(const tank of tanks){tank.initial=tank.capacity*tank.initialPercent/100;tank.stored=tank.initial;tank.inflow=0;tank.excess=0;tank.supplied=0;tank.unmet=0;tank.requested=0;tank.days=[];totals.initial+=tank.initial;}
 const days=rainfall.map((mm,i)=>{const day={day:i+1,rain:mm,inflow:0,excess:0,supplied:0,unmet:0,requested:0,stored:0};
  for(const tank of tanks){const start=tank.stored,inflow=tank.area*mm*runoff,available=start+inflow,excess=Math.max(0,available-tank.capacity),captured=Math.min(tank.capacity,available),supplied=Math.min(captured,tank.dailyUse),unmet=tank.dailyUse-supplied,stored=captured-supplied,row={day:i+1,rain:mm,start,inflow,excess,supplied,unmet,requested:tank.dailyUse,stored};
   tank.stored=stored;tank.days.push(row);for(const key of ['inflow','excess','supplied','unmet','requested']){tank[key]+=row[key];day[key]+=row[key];totals[key]+=row[key];}day.stored+=stored;
  }return day;
 });
 for(const tank of tanks){tank.dryDaysLeft=tank.dailyUse>0?tank.stored/tank.dailyUse:null;totals.stored+=tank.stored;}
 const active=tanks.filter(t=>t.dailyUse>0),dryDaysLeft=active.length?Math.min(...active.map(t=>t.dryDaysLeft)):null;
 return {days,tanks,totals,dryDaysLeft,assumption:'Each day captures rainfall up to tank capacity before withdrawing that tank’s constant daily demand. No transfers between tanks or further rain are assumed for days-left estimates.'};
}
root.HopeRainDays={calculate,ids:[...IDS]};
})(typeof window!=='undefined'?window:globalThis);
