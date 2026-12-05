(() => {
  "use strict";

  const svg=document.getElementById("story-graph");
  const camera=document.getElementById("story-graph-camera");
  const edgeLayer=document.getElementById("story-edge-layer");
  const nodeLayer=document.getElementById("story-node-layer");
  const detailHost=document.getElementById("story-detail");
  const searchInput=document.getElementById("story-search");
  const filterSelect=document.getElementById("story-filter");
  const resetButton=document.getElementById("story-reset");
  const countLabel=document.getElementById("story-visible-count");
  const zoomLabel=document.getElementById("story-graph-zoom");
  const sceneCount=document.getElementById("story-scene-count");
  const pointCount=document.getElementById("story-point-count");
  const coverageNote=document.getElementById("story-coverage-note");
  const zoomIn=document.getElementById("story-zoom-in");
  const zoomOut=document.getElementById("story-zoom-out");
  const fitButton=document.getElementById("story-graph-fit");
  const viewport=document.getElementById("story-graph-viewport");

  const SVG_NS="http://www.w3.org/2000/svg";
  const WIDTH=1700,HEIGHT=1100;
  const palette={copper:"#c87955",steel:"#91a8b5",gold:"#c6aa77",sage:"#8eaaa0"};

  const escapeHtml=(value)=>String(value==null?"":value).replace(/[&<>"']/g,(char)=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));
  const normalise=(value)=>String(value||"").toLocaleLowerCase("tr-TR")
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");

  let data=null;
  let nodes=[];
  let edges=[];
  let nodeElements=new Map();
  let edgeElements=[];
  let selectedId="scene-50";
  let visibleIds=new Set();
  let searchMatches=new Set();
  let cameraState={x:0,y:0,scale:1};
  let interaction=null;
  let pointers=new Map();

  const threadById=(id)=>data.threads.find((thread)=>thread.id===id);
  const getViewBox=()=>({width:WIDTH,height:HEIGHT});

  const buildEdges=()=>{
    const result=[],byThread=new Map();
    data.nodes.forEach((node)=>{
      if(!byThread.has(node.thread))byThread.set(node.thread,[]);
      byThread.get(node.thread).push(node);
    });
    byThread.forEach((items)=>{
      items.sort((a,b)=>a.scene-b.scene);
      for(let i=1;i<items.length;i+=1){
        result.push({from:items[i-1].id,to:items[i].id,kind:"sequence"});
      }
    });
    (data.connections||[]).forEach((edge)=>result.push(edge));
    return result;
  };

  const layoutNodes=()=>{
    const anchors={
      oguz:{x:350,y:315},
      state:{x:1220,y:315},
      school:{x:1040,y:825},
      research:{x:370,y:850}
    };
    const perThread=new Map();
    data.nodes.forEach((node)=>{
      if(!perThread.has(node.thread))perThread.set(node.thread,[]);
      perThread.get(node.thread).push(node);
    });

    nodes=data.nodes.map((source)=>{
      const node={...source};
      const list=perThread.get(node.thread);
      const index=list.findIndex((item)=>item.id===node.id);
      const anchor=anchors[node.thread]||{x:850,y:550};
      const angle=index*2.399963229728653;
      const radius=27+Math.sqrt(index+1)*31;
      node.x=anchor.x+Math.cos(angle)*radius;
      node.y=anchor.y+Math.sin(angle)*radius;
      node.anchorX=anchor.x;
      node.anchorY=anchor.y;
      node.degree=0;
      node.radius=5;
      return node;
    });

    const byId=new Map(nodes.map((node)=>[node.id,node]));
    edges.forEach((edge)=>{
      const a=byId.get(edge.from),b=byId.get(edge.to);
      if(a&&b){a.degree+=1;b.degree+=1;}
    });
    nodes.forEach((node)=>{node.radius=4.8+Math.min(node.degree,4)*1.15;});

    // A lightweight force layout: connected scenes attract each other while
    // nearby nodes repel. The four narrative groups retain separate centres.
    for(let iteration=0;iteration<360;iteration+=1){
      const alpha=1-iteration/360;
      edges.forEach((edge)=>{
        const a=byId.get(edge.from),b=byId.get(edge.to);
        if(!a||!b)return;
        const dx=b.x-a.x,dy=b.y-a.y;
        const distance=Math.max(1,Math.hypot(dx,dy));
        const desired=edge.kind==="cross"?245:88;
        const strength=edge.kind==="cross"?.00055:.018;
        const force=(distance-desired)*strength*alpha;
        const fx=dx/distance*force,fy=dy/distance*force;
        a.x+=fx;a.y+=fy;b.x-=fx;b.y-=fy;
      });

      for(let i=0;i<nodes.length;i+=1){
        const a=nodes[i];
        for(let j=i+1;j<nodes.length;j+=1){
          const b=nodes[j];
          let dx=b.x-a.x,dy=b.y-a.y;
          let distance=Math.hypot(dx,dy);
          if(distance<.01){dx=.01;dy=.01;distance=.014;}
          const minimum=72;
          if(distance<minimum){
            const force=(minimum-distance)*.027*alpha;
            const fx=dx/distance*force,fy=dy/distance*force;
            a.x-=fx;a.y-=fy;b.x+=fx;b.y+=fy;
          }else{
            const force=(1050/(distance*distance))*alpha;
            const fx=dx/distance*force,fy=dy/distance*force;
            a.x-=fx;a.y-=fy;b.x+=fx;b.y+=fy;
          }
        }
      }

      nodes.forEach((node)=>{
        node.x+=(node.anchorX-node.x)*.0018*alpha;
        node.y+=(node.anchorY-node.y)*.0018*alpha;
      });
    }

    // Fit the force layout into the SVG coordinate space with a clear margin.
    const minX=Math.min(...nodes.map((node)=>node.x));
    const maxX=Math.max(...nodes.map((node)=>node.x));
    const minY=Math.min(...nodes.map((node)=>node.y));
    const maxY=Math.max(...nodes.map((node)=>node.y));
    const rangeX=Math.max(1,maxX-minX),rangeY=Math.max(1,maxY-minY);
    const factor=Math.min((WIDTH-260)/rangeX,(HEIGHT-220)/rangeY);
    const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2;
    nodes.forEach((node)=>{
      node.x=(node.x-centerX)*factor+WIDTH/2;
      node.y=(node.y-centerY)*factor+HEIGHT/2;
    });
  };

  const updateCamera=()=>{
    camera.setAttribute("transform","translate("+cameraState.x+" "+cameraState.y+") scale("+cameraState.scale+")");
    zoomLabel.textContent="GÖRÜNÜM %"+Math.round(cameraState.scale*100);
  };

  const fitGraph=()=>{
    cameraState={x:0,y:0,scale:1};
    updateCamera();
  };

  const clientToSvg=(event)=>{
    const rect=svg.getBoundingClientRect();
    const unitScale=Math.min(rect.width/WIDTH,rect.height/HEIGHT);
    const drawnWidth=WIDTH*unitScale,drawnHeight=HEIGHT*unitScale;
    const offsetX=(rect.width-drawnWidth)/2,offsetY=(rect.height-drawnHeight)/2;
    return {
      x:(event.clientX-rect.left-offsetX)/unitScale,
      y:(event.clientY-rect.top-offsetY)/unitScale,
      unitScale
    };
  };

  const graphPointFromPointer=(event)=>{
    const point=clientToSvg(event);
    return {x:(point.x-cameraState.x)/cameraState.scale,y:(point.y-cameraState.y)/cameraState.scale};
  };

  const setEmptyDetail=(message)=>{
    detailHost.innerHTML='<div class="story-detail-empty"><span class="story-detail-mark">AOD / 1985</span><p>'+
      escapeHtml(message||"Bir gelişme noktası seç.")+
      '</p><small>Seçtiğin sahnenin özeti ve hikâye içindeki bağlantıları burada gösterilecek.</small></div>';
  };

  const updateNodeEmphasis=()=>{
    const neighbourIds=new Set();
    edges.forEach((edge)=>{
      if(edge.from===selectedId)neighbourIds.add(edge.to);
      if(edge.to===selectedId)neighbourIds.add(edge.from);
    });
    const query=normalise(searchInput.value.trim());
    searchMatches=new Set(query?nodes.filter((node)=>{
      const thread=threadById(node.thread);
      return normalise([node.title,node.summary,node.date,node.time,node.scene,thread?thread.title:"",thread?thread.name:""].join(" ")).includes(query);
    }).map((node)=>node.id):[]);

    nodeElements.forEach((element,id)=>{
      const isSelected=id===selectedId;
      const isNeighbour=neighbourIds.has(id);
      const dimBySelection=Boolean(selectedId)&&!query&&!isSelected&&!isNeighbour;
      const dimBySearch=Boolean(query)&&!searchMatches.has(id);
      element.classList.toggle("is-selected",isSelected);
      element.classList.toggle("is-neighbour",isNeighbour);
      element.classList.toggle("is-dimmed",dimBySelection||dimBySearch);
      element.classList.toggle("is-search-match",searchMatches.has(id));
    });

    edgeElements.forEach(({element,edge})=>{
      const linked=edge.from===selectedId||edge.to===selectedId;
      const dimBySelection=Boolean(selectedId)&&!query&&!linked;
      const dimBySearch=Boolean(query)&&!searchMatches.has(edge.from)&&!searchMatches.has(edge.to);
      element.classList.toggle("is-highlighted",linked);
      element.classList.toggle("is-dimmed",dimBySelection||dimBySearch);
    });
  };

  const renderDetail=(node)=>{
    if(!node){setEmptyDetail("Aradığın sahne bu görünümde bulunamadı.");return;}
    const thread=threadById(node.thread),neighbours=[];
    edges.forEach((edge)=>{
      if(edge.from===node.id){
        const linked=nodes.find((item)=>item.id===edge.to);
        if(linked)neighbours.push({node:linked,label:edge.kind==="cross"?"Diğer hikâye hattı":"Sonraki sahne"});
      }
      if(edge.to===node.id){
        const linked=nodes.find((item)=>item.id===edge.from);
        if(linked)neighbours.push({node:linked,label:edge.kind==="cross"?"Diğer hikâye hattı":"Önceki sahne"});
      }
    });
    const seen=new Set();
    const unique=neighbours.filter((item)=>{
      if(seen.has(item.node.id))return false;
      seen.add(item.node.id);return true;
    });
    const linksMarkup=unique.length?unique.map((item)=>
      '<button class="story-detail-link" type="button" data-story-related="'+escapeHtml(item.node.id)+'">'+
      '<span>'+escapeHtml(item.label)+' / '+String(item.node.scene).padStart(2,"0")+'. sahne</span><br>'+
      escapeHtml(item.node.title)+'</button>'
    ).join(""):'<p class="story-detail-summary">Bu noktanın doğrudan bağlantılı başka bir sahnesi bulunmuyor.</p>';

    detailHost.innerHTML=
      '<div class="story-detail-main">'+
        '<p class="story-detail-kicker">SAHNE '+String(node.scene).padStart(2,"0")+' / '+escapeHtml(thread?thread.name:"HİKÂYE KAYDI")+'</p>'+
        '<h3>'+escapeHtml(node.title)+'</h3>'+
        '<p class="story-detail-meta"><span>'+escapeHtml(node.date)+'</span><span>'+escapeHtml(node.time||"Saat belirtilmemiş")+'</span><span>'+escapeHtml(thread?thread.title:"")+'</span></p>'+
        '<p class="story-detail-summary">'+escapeHtml(node.summary)+'</p>'+
      '</div>'+
      '<aside class="story-detail-side"><p class="story-detail-side-label">BAĞLANTILI NOKTALAR</p>'+
        '<div class="story-detail-links">'+linksMarkup+'</div></aside>';

    detailHost.querySelectorAll("[data-story-related]").forEach((button)=>{
      button.addEventListener("click",()=>{
        selectNode(button.dataset.storyRelated);
        focusNode(button.dataset.storyRelated);
      });
    });
  };

  const selectNode=(id)=>{
    const node=nodes.find((item)=>item.id===id);
    if(!node||!visibleIds.has(id))return;
    selectedId=id;
    renderDetail(node);
    updateNodeEmphasis();
  };

  const focusNode=(id)=>{
    const node=nodes.find((item)=>item.id===id);
    if(!node)return;
    const scale=Math.max(cameraState.scale,1.45);
    cameraState.scale=Math.min(3.4,scale);
    cameraState.x=WIDTH/2-node.x*cameraState.scale;
    cameraState.y=HEIGHT/2-node.y*cameraState.scale;
    updateCamera();
  };

  const createGraphMarkup=()=>{
    const byId=new Map(nodes.map((node)=>[node.id,node]));
    edgeLayer.innerHTML=edges.filter((edge)=>visibleIds.has(edge.from)&&visibleIds.has(edge.to)).map((edge)=>{
      const a=byId.get(edge.from),b=byId.get(edge.to);
      const edgeClass=edge.kind==="cross"?"story-graph-edge story-graph-edge-cross":"story-graph-edge";
      return '<line class="'+edgeClass+'" data-edge-from="'+escapeHtml(edge.from)+'" data-edge-to="'+escapeHtml(edge.to)+
        '" x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'"/>';
    }).join("");

    edgeElements=Array.from(edgeLayer.querySelectorAll("[data-edge-from]")).map((element)=>{
      const edge=edges.find((item)=>item.from===element.dataset.edgeFrom&&item.to===element.dataset.edgeTo);
      return {element,edge};
    });

    nodeLayer.innerHTML=nodes.filter((node)=>visibleIds.has(node.id)).map((node)=>{
      const thread=threadById(node.thread);
      const color=palette[thread?thread.tone:""]||"#c9aa79";
      const radius=node.radius;
      return '<g class="story-graph-node" data-story-node="'+escapeHtml(node.id)+'" data-thread="'+escapeHtml(node.thread)+
        '" tabindex="0" role="button" aria-label="Sahne '+node.scene+': '+escapeHtml(node.title)+
        '" style="color:'+color+'">'+
        '<circle cx="'+node.x+'" cy="'+node.y+'" r="'+radius+'" fill="'+color+'"/>'+
        '<text x="'+(node.x+radius+10)+'" y="'+(node.y+5)+'">'+escapeHtml(node.title)+'</text>'+
        '<title>'+escapeHtml("Sahne "+node.scene+" · "+node.date+" · "+node.title)+'</title>'+
        '</g>';
    }).join("");

    nodeElements=new Map(Array.from(nodeLayer.querySelectorAll("[data-story-node]")).map((element)=>[element.dataset.storyNode,element]));
    nodeElements.forEach((element,id)=>{
      element.addEventListener("click",(event)=>{
        if(interaction&&interaction.moved)return;
        selectNode(id);
      });
      element.addEventListener("keydown",(event)=>{
        if(event.key==="Enter"||event.key===" "){
          event.preventDefault();selectNode(id);
        }
      });
    });
    updateNodeEmphasis();
  };

  const render=()=>{
    const filter=filterSelect.value;
    visibleIds=new Set(nodes.filter((node)=>!filter||node.thread===filter).map((node)=>node.id));
    createGraphMarkup();
    countLabel.textContent=visibleIds.size+" / "+data.meta.sceneCount+" SAHNE GÖSTERİLİYOR";
    if(!visibleIds.has(selectedId)){
      const first=nodes.find((node)=>visibleIds.has(node.id));
      selectedId=first?first.id:null;
    }
    if(selectedId){
      const node=nodes.find((item)=>item.id===selectedId);
      renderDetail(node);
    }else{
      setEmptyDetail("Bu hikâye hattında henüz kayıt yok.");
    }
    updateNodeEmphasis();
    fitGraph();
  };

  const zoomAt=(clientX,clientY,factor)=>{
    const point=clientToSvg({clientX,clientY});
    const px=point.x,py=point.y;
    const oldScale=cameraState.scale;
    const newScale=Math.max(.45,Math.min(3.8,oldScale*factor));
    const ratio=newScale/oldScale;
    cameraState.x=px-(px-cameraState.x)*ratio;
    cameraState.y=py-(py-cameraState.y)*ratio;
    cameraState.scale=newScale;
    updateCamera();
  };

  const zoomFromCenter=(factor)=>{
    const rect=svg.getBoundingClientRect();
    zoomAt(rect.left+rect.width/2,rect.top+rect.height/2,factor);
  };

  const renderSearchState=()=>{
    updateNodeEmphasis();
    const query=normalise(searchInput.value.trim());
    if(query&&searchMatches.size){
      const first=nodes.find((node)=>searchMatches.has(node.id));
      if(first)selectNode(first.id);
    }
  };

  const bindPointerEvents=()=>{
    svg.addEventListener("pointerdown",(event)=>{
      if(event.button!==undefined&&event.button!==0)return;
      const nodeElement=event.target.closest?event.target.closest("[data-story-node]"):null;
      interaction={
        kind:nodeElement?"node":"pan",
        id:nodeElement?nodeElement.dataset.storyNode:null,
        pointerId:event.pointerId,
        startX:event.clientX,startY:event.clientY,
        lastX:event.clientX,lastY:event.clientY,
        startCamera:{...cameraState},
        moved:false,
        startNode:nodeElement?nodes.find((node)=>node.id===nodeElement.dataset.storyNode):null,
        startGraphPoint:graphPointFromPointer(event)
      };
      if(interaction.startNode){
        interaction.startNodeX=interaction.startNode.x;
        interaction.startNodeY=interaction.startNode.y;
      }
      svg.setPointerCapture(event.pointerId);
      if(interaction.kind==="pan")viewport.classList.add("is-panning");
    });

    svg.addEventListener("pointermove",(event)=>{
      if(!interaction||interaction.pointerId!==event.pointerId)return;
      const dx=event.clientX-interaction.startX,dy=event.clientY-interaction.startY;
      if(Math.hypot(dx,dy)>3)interaction.moved=true;
      if(!interaction.moved)return;

      if(interaction.kind==="pan"){
        const point=clientToSvg({clientX:interaction.startX,clientY:interaction.startY});
        cameraState.x=interaction.startCamera.x+dx/point.unitScale;
        cameraState.y=interaction.startCamera.y+dy/point.unitScale;
        updateCamera();
      }else if(interaction.kind==="node"&&interaction.startNode){
        const point=graphPointFromPointer(event);
        interaction.startNode.x=point.x;
        interaction.startNode.y=point.y;
        const element=nodeElements.get(interaction.id);
        if(element){
          const circle=element.querySelector("circle");
          const label=element.querySelector("text");
          circle.setAttribute("cx",point.x);circle.setAttribute("cy",point.y);
          label.setAttribute("x",point.x+interaction.startNode.radius+10);
          label.setAttribute("y",point.y+5);
          const title=element.querySelector("title");
          // The node is moved visually; its existing title and event identity remain unchanged.
        }
        edgeElements.forEach(({element,edge})=>{
          if(edge.from===interaction.id){
            element.setAttribute("x1",point.x);element.setAttribute("y1",point.y);
          }
          if(edge.to===interaction.id){
            element.setAttribute("x2",point.x);element.setAttribute("y2",point.y);
          }
        });
      }
      interaction.lastX=event.clientX;interaction.lastY=event.clientY;
    });

    const finish=(event)=>{
      if(!interaction||interaction.pointerId!==event.pointerId)return;
      const previous=interaction;
      interaction=null;
      viewport.classList.remove("is-panning");
      if(previous.kind==="node"&&!previous.moved&&previous.id)selectNode(previous.id);
      if(previous.kind==="node"&&previous.moved)updateNodeEmphasis();
    };
    svg.addEventListener("pointerup",finish);
    svg.addEventListener("pointercancel",finish);
    svg.addEventListener("wheel",(event)=>{
      event.preventDefault();
      zoomAt(event.clientX,event.clientY,event.deltaY<0?1.12:.89);
    },{passive:false});
  };

  const init=async()=>{
    try{
      const response=await fetch("story-development.json",{cache:"no-store"});
      if(!response.ok)throw new Error("Hikâye verisi alınamadı ("+response.status+").");
      data=await response.json();
      edges=buildEdges();
      layoutNodes();

      sceneCount.textContent=String(data.meta.sceneCount);
      pointCount.textContent=String(data.meta.mappedPoints);
      coverageNote.textContent=data.meta.note;
      filterSelect.innerHTML='<option value="">Tüm hikâye hatları</option>'+data.threads.map((thread)=>
        '<option value="'+escapeHtml(thread.id)+'">'+escapeHtml(thread.title)+'</option>'
      ).join("");

      searchInput.addEventListener("input",renderSearchState);
      filterSelect.addEventListener("change",render);
      resetButton.addEventListener("click",()=>{
        searchInput.value="";filterSelect.value="";selectedId="scene-50";
        render();
      });
      zoomIn.addEventListener("click",()=>zoomFromCenter(1.22));
      zoomOut.addEventListener("click",()=>zoomFromCenter(.82));
      fitButton.addEventListener("click",fitGraph);
      bindPointerEvents();
      render();
    }catch(error){
      countLabel.textContent="HİKÂYE HARİTASI YÜKLENEMEDİ";
      setEmptyDetail("Kayıt dosyasına erişilemedi.");
      console.error(error);
    }
  };

  if(svg&&camera&&edgeLayer&&nodeLayer&&detailHost&&searchInput&&filterSelect&&resetButton)init();
})();