(() => {
  "use strict";
  const lanesHost=document.getElementById("story-lanes");
  const treeContent=document.getElementById("story-tree-content");
  const connectionsSvg=document.getElementById("story-connections");
  const detailHost=document.getElementById("story-detail");
  const searchInput=document.getElementById("story-search");
  const filterSelect=document.getElementById("story-filter");
  const resetButton=document.getElementById("story-reset");
  const visibleCount=document.getElementById("story-visible-count");
  const pointCount=document.getElementById("story-point-count");
  const sceneCount=document.getElementById("story-scene-count");
  const coverageNote=document.getElementById("story-coverage-note");
  const scrollHost=document.getElementById("story-map-scroll");

  const escapeHtml=(value)=>String(value==null?"":value).replace(/[&<>"']/g,(char)=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));
  const normalise=(value)=>String(value||"").toLocaleLowerCase("tr-TR")
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");

  let data=null,selectedId="scene-50",visibleNodes=[],allEdges=[];

  const setEmptyDetail=(message)=>{
    detailHost.innerHTML='<div class="story-detail-empty"><span class="story-detail-mark">AOD / 1985</span><p>'+
      escapeHtml(message||"Bir gelişme noktası seç.")+
      '</p><small>Seçtiğin sahnenin özeti ve hikâye içindeki bağlantıları burada gösterilecek.</small></div>';
  };

  const threadById=(id)=>data.threads.find((thread)=>thread.id===id);

  const buildEdges=()=>{
    const edges=[],byThread=new Map();
    data.nodes.forEach((node)=>{
      if(!byThread.has(node.thread))byThread.set(node.thread,[]);
      byThread.get(node.thread).push(node);
    });
    byThread.forEach((nodes)=>{
      nodes.sort((a,b)=>a.scene-b.scene);
      for(let i=1;i<nodes.length;i+=1)edges.push({from:nodes[i-1].id,to:nodes[i].id,kind:"sequence"});
    });
    (data.connections||[]).forEach((edge)=>edges.push(edge));
    return edges;
  };

  const renderDetail=(node)=>{
    if(!node){setEmptyDetail("Aradığın sahne bu görünümde bulunamadı.");return;}
    const thread=threadById(node.thread),neighbours=[];
    allEdges.forEach((edge)=>{
      if(edge.from===node.id){
        const linked=data.nodes.find((item)=>item.id===edge.to);
        if(linked)neighbours.push({node:linked,label:edge.kind==="cross"?"Kesişen hat":"Sonraki sahne"});
      }
      if(edge.to===node.id){
        const linked=data.nodes.find((item)=>item.id===edge.from);
        if(linked)neighbours.push({node:linked,label:edge.kind==="cross"?"Bağlantılı gelişme":"Önceki sahne"});
      }
    });
    const unique=[],seen=new Set();
    neighbours.forEach((item)=>{if(!seen.has(item.node.id)){seen.add(item.node.id);unique.push(item);}});
    const linksMarkup=unique.length?unique.map((item)=>
      '<button class="story-detail-link" type="button" data-story-related="'+escapeHtml(item.node.id)+'">'+
      '<span>'+escapeHtml(item.label)+' / '+String(item.node.scene).padStart(2,"0")+'. sahne</span><br>'+
      escapeHtml(item.node.title)+'</button>'
    ).join(""):'<p class="story-detail-summary">Bu nokta, haritada kendi hikâye hattının başlangıcı olarak duruyor.</p>';

    detailHost.innerHTML=
      '<div class="story-detail-main">'+
        '<p class="story-detail-kicker">SAHNE '+String(node.scene).padStart(2,"0")+' / '+escapeHtml(thread?thread.name:"HİKÂYE KAYDI")+'</p>'+
        '<h3>'+escapeHtml(node.title)+'</h3>'+
        '<p class="story-detail-meta"><span>'+escapeHtml(node.date)+'</span><span>'+escapeHtml(node.time||"Saat belirtilmemiş")+'</span><span>'+escapeHtml(thread?thread.title:"")+'</span></p>'+
        '<p class="story-detail-summary">'+escapeHtml(node.summary)+'</p>'+
      '</div>'+
      '<aside class="story-detail-side"><p class="story-detail-side-label">BU NOKTANIN BAĞLANTILARI</p>'+
        '<div class="story-detail-links">'+linksMarkup+'</div></aside>';

    detailHost.querySelectorAll("[data-story-related]").forEach((button)=>{
      button.addEventListener("click",()=>selectNode(button.dataset.storyRelated,true));
    });
  };

  const selectNode=(id,moveToNode)=>{
    const node=data.nodes.find((item)=>item.id===id);
    if(!node)return;
    selectedId=id;
    document.querySelectorAll(".story-node").forEach((button)=>{
      const selected=button.dataset.storyNode===id;
      button.classList.toggle("is-selected",selected);
      button.setAttribute("aria-pressed",String(selected));
    });
    renderDetail(node);
    if(moveToNode){
      const button=document.querySelector('[data-story-node="'+id+'"]');
      if(button)button.scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"});
    }
  };

  const drawConnections=()=>{
    if(!treeContent||!connectionsSvg)return;
    const bounds=treeContent.getBoundingClientRect();
    const width=Math.max(treeContent.scrollWidth,bounds.width);
    const height=Math.max(treeContent.scrollHeight,bounds.height);
    connectionsSvg.setAttribute("viewBox","0 0 "+width+" "+height);
    connectionsSvg.setAttribute("width",String(width));
    connectionsSvg.setAttribute("height",String(height));
    connectionsSvg.style.width=width+"px";
    connectionsSvg.style.height=height+"px";
    const visibleIds=new Set(visibleNodes.map((node)=>node.id)),paths=[],used=new Set();

    allEdges.forEach((edge)=>{
      if(!visibleIds.has(edge.from)||!visibleIds.has(edge.to))return;
      const key=edge.from+">"+edge.to;
      if(used.has(key))return;
      used.add(key);
      const from=document.querySelector('[data-story-node="'+edge.from+'"]');
      const to=document.querySelector('[data-story-node="'+edge.to+'"]');
      if(!from||!to)return;
      const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
      const x1=a.right-bounds.left,y1=a.top+a.height/2-bounds.top;
      const x2=b.left-bounds.left,y2=b.top+b.height/2-bounds.top;
      const span=Math.max(35,Math.abs(x2-x1)*.42),direction=x2>=x1?1:-1;
      const c1=x1+span*direction,c2=x2-span*direction;
      const className=edge.kind==="cross"?"story-edge story-edge-cross":"story-edge";
      paths.push('<path class="'+className+'" d="M '+x1+" "+y1+" C "+c1+" "+y1+", "+c2+" "+y2+", "+x2+" "+y2+'"/>');
    });
    connectionsSvg.innerHTML=paths.join("");
  };

  const render=()=>{
    const query=normalise(searchInput.value.trim()),threadFilter=filterSelect.value;
    visibleNodes=data.nodes.filter((node)=>{
      if(threadFilter&&node.thread!==threadFilter)return false;
      if(!query)return true;
      const thread=threadById(node.thread);
      const content=normalise([node.title,node.summary,node.date,node.time,thread?thread.title:"",thread?thread.name:"",node.scene].join(" "));
      return content.includes(query);
    });

    const visibleThreads=data.threads.filter((thread)=>visibleNodes.some((node)=>node.thread===thread.id));
    if(!visibleNodes.length){
      lanesHost.innerHTML='<p class="story-no-results">Bu aramayla eşleşen bir gelişme bulunamadı.</p>';
      connectionsSvg.innerHTML="";
      visibleCount.textContent="0 / "+data.meta.sceneCount+" SAHNE GÖSTERİLİYOR";
      setEmptyDetail("Eşleşen bir sahne bulunamadı.");
      return;
    }

    lanesHost.innerHTML=visibleThreads.map((thread)=>{
      const nodes=visibleNodes.filter((node)=>node.thread===thread.id).sort((a,b)=>a.scene-b.scene);
      const cards=nodes.map((node)=>
        '<button class="story-node" type="button" data-story-node="'+escapeHtml(node.id)+'" aria-pressed="false">'+
          '<span class="story-node-top"><span class="story-node-scene">SAHNE '+String(node.scene).padStart(2,"0")+'</span><i class="story-node-dot" aria-hidden="true"></i></span>'+
          '<span class="story-node-date">'+escapeHtml(node.date)+(node.time?' / '+escapeHtml(node.time):'')+'</span>'+
          '<strong class="story-node-title">'+escapeHtml(node.title)+'</strong>'+
          '<span class="story-node-summary">'+escapeHtml(node.summary)+'</span>'+
          '<span class="story-node-open">KAYDI AÇ ↗</span>'+
        '</button>'
      ).join("");
      return '<section class="story-lane" data-thread="'+escapeHtml(thread.id)+'" data-tone="'+escapeHtml(thread.tone)+'" aria-label="'+escapeHtml(thread.title)+'">'+
        '<div class="story-lane-label">'+
          '<span class="story-lane-number">'+escapeHtml(thread.number)+' / HİKÂYE HATTI</span>'+
          '<strong class="story-lane-title">'+escapeHtml(thread.title)+'</strong>'+
          '<span class="story-lane-name">'+escapeHtml(thread.name)+'</span>'+
          '<p class="story-lane-description">'+escapeHtml(thread.description)+'</p>'+
        '</div><div class="story-track">'+cards+'</div></section>';
    }).join("");

    lanesHost.querySelectorAll("[data-story-node]").forEach((button)=>{
      button.addEventListener("click",()=>selectNode(button.dataset.storyNode,false));
    });
    visibleCount.textContent=visibleNodes.length+" / "+data.meta.sceneCount+" SAHNE GÖSTERİLİYOR";
    if(!visibleNodes.some((node)=>node.id===selectedId))selectedId=visibleNodes[visibleNodes.length-1].id;
    selectNode(selectedId,false);
    requestAnimationFrame(()=>requestAnimationFrame(drawConnections));
  };

  const init=async()=>{
    try{
      const response=await fetch("story-development.json",{cache:"no-store"});
      if(!response.ok)throw new Error("Hikâye verisi alınamadı ("+response.status+").");
      data=await response.json();
      allEdges=buildEdges();
      sceneCount.textContent=String(data.meta.sceneCount);
      pointCount.textContent=String(data.meta.mappedPoints);
      coverageNote.textContent=data.meta.note;
      filterSelect.innerHTML='<option value="">Tüm hikâye hatları</option>'+data.threads.map((thread)=>
        '<option value="'+escapeHtml(thread.id)+'">'+escapeHtml(thread.title)+'</option>'
      ).join("");
      searchInput.addEventListener("input",render);
      filterSelect.addEventListener("change",render);
      resetButton.addEventListener("click",()=>{
        searchInput.value="";filterSelect.value="";selectedId="scene-50";render();
        scrollHost.scrollTo({left:0,top:0,behavior:"smooth"});
      });
      window.addEventListener("resize",()=>requestAnimationFrame(drawConnections));
      if(window.ResizeObserver){
        const observer=new ResizeObserver(()=>requestAnimationFrame(drawConnections));
        observer.observe(treeContent);
      }
      render();
    }catch(error){
      lanesHost.innerHTML='<p class="story-no-results">Hikâye ağacı yüklenemedi. Sayfayı yenileyerek tekrar deneyebilirsin.</p>';
      setEmptyDetail("Kayıt dosyasına erişilemedi.");
      console.error(error);
    }
  };
  if(lanesHost&&treeContent&&detailHost&&searchInput&&filterSelect&&resetButton)init();
})();