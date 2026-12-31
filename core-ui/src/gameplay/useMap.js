import { useCallback, useEffect, useRef, useState } from 'react';
import { mapView } from './map.mjs';

export default function useMap(api,runner,latest){
  const [snapshot,set]=useState({map:null,error:'',loading:true});
  const refreshRef=useRef(()=>{});
  const refresh=useCallback(()=>refreshRef.current(),[]);
  useEffect(()=>{
    let alive=true,version=0;
    function receive(result){
      if(!alive)return;
      try{
        if(result?.ok!==true||result.pending)throw Error(result?.error||'Mapa indisponível: projeção ainda não confirmada.');
        const map=mapView(result.data);latest.current=map;runner.observe(map);
        set({source:api,map,error:'',loading:false});
      }catch(e){
        latest.current=null;runner.observe(null);
        set({source:api,map:null,error:e.message||'Mapa indisponível.',loading:false});
      }
    }
    async function load(){
      const ticket=++version;
      try{const result=await api.query('map');if(ticket===version)receive(result);}
      catch{if(ticket===version)receive({ok:false,error:'Não foi possível consultar o mapa.'});}
    }
    // Uma leitura lenta nunca deve ressuscitar dados anteriores à revogação recebida pela inscrição.
    let off;
    try {load();off=api.subscribe('map',{},result=>{version++;receive(result)});
      if(typeof off!=='function')throw Error();refreshRef.current=load;}
    catch{version++;receive({ok:false,error:'Mapa indisponível: não foi possível acompanhar a sessão.'});}
    return ()=>{alive=false;version++;refreshRef.current=()=>{};latest.current=null;runner.cancel();if(typeof off==='function')off();};
  },[api,runner,latest]);
  return snapshot.source===api?{...snapshot,refresh}:{map:null,error:'',loading:true,refresh};
}
