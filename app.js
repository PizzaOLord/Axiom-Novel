const app=document.querySelector('#app'),
dialog=document.querySelector('#settings-dialog'),
fontSize=document.querySelector('#font-size'),
readingWidth=document.querySelector('#reading-width'),
themeSelect=document.querySelector('#theme-select');

let catalogue=[],byNumber=new Map(),activeVolume='all';

const preferences=JSON.parse(
    localStorage.getItem('ima-settings')||
    '{"fontSize":19,"width":740,"theme":"night","align":"center"}'
);

preferences.align??='center';

function settings(){
    document.documentElement.style.setProperty('--reader-size',`${preferences.fontSize}px`);
    document.documentElement.style.setProperty('--reader-width',`${preferences.width}px`);
    document.body.classList.toggle('parchment',preferences.theme==='parchment');

    fontSize.value=preferences.fontSize;
    readingWidth.value=preferences.width;
    themeSelect.value=preferences.theme;

    localStorage.setItem('ima-settings',JSON.stringify(preferences));
}

function esc(x){
    return String(x).replace(/[&<>'"]/g,c=>({
        '&':'&amp;',
        '<':'&lt;',
        '>':'&gt;',
        "'":'&#39;',
        '"':'&quot;'
    }[c]));
}

const href=n=>`#read/${n}`;

/* CHAPTER FOLDER SELECTION */
function chapterPath(c){
    const folder=Number(c.number)<=1000
        ?'chapters'
        :'chapters_extended';

    return `content/${folder}/${encodeURIComponent(c.file)}`;
}

/* HOME PAGE */
function home(){
    app.innerHTML=`
        <section class="hero">
            <div>
                <div class="sigil"><span>∞</span></div>
                <div class="eyebrow">The Axiom Archive</div>
                <h1>Infinite Mage</h1>
                <p>A private reader for Shirone’s journey: organized across 51 volumes and 1,277 chapters, made with love by Axiom.</p>
                <div class="hero-actions">
                    <a class="button" href="#library">Enter the library</a>
                    <a class="button ghost" href="${href(Number(localStorage.getItem('ima-progress')||1))}">Continue reading</a>
                </div>
            </div>
        </section>`;
}

/* LIBRARY */
function library(){
    let vs=[...new Set(catalogue.map(c=>c.volume))].sort((a,b)=>a-b);

    app.innerHTML=`
        <section class="library">
            <div class="library-head">
                <div>
                    <div class="eyebrow">51 volumes · 1,277 chapters</div>
                    <h1>The Library of Alpheas</h1>
                </div>
                <input class="search" id="chapter-search" placeholder="Search chapter number or title" autocomplete="off">
            </div>

            <div class="volume-grid">
                <button class="volume-button ${activeVolume==='all'?'active':''}" data-volume="all">
                    <span>Collection</span>
                    <strong>All volumes</strong>
                </button>

                ${vs.map(v=>`
                    <button class="volume-button ${activeVolume===v?'active':''}" data-volume="${v}">
                        <span>Volume</span>
                        <strong>${String(v).padStart(2,'0')}</strong>
                    </button>
                `).join('')}
            </div>

            <div class="chapter-list" id="chapter-list"></div>
        </section>`;

    document.querySelectorAll('[data-volume]').forEach(b=>{
        b.onclick=()=>{
            activeVolume=b.dataset.volume==='all'
                ?'all'
                :Number(b.dataset.volume);
            library();
        };
    });

    document.querySelector('#chapter-search').oninput=e=>chapters(e.target.value);

    chapters('');
}

function chapters(q){
    let s=q.trim().toLowerCase();

    let items=catalogue.filter(c=>
        (activeVolume==='all'||c.volume===activeVolume)&&
        (!s||String(c.number).includes(s)||c.title.toLowerCase().includes(s))
    );

    let list=document.querySelector('#chapter-list');

    list.innerHTML=items.length
        ?items.map(c=>`
            <a class="chapter-card" href="${href(c.number)}">
                <span class="chapter-number">CH ${String(c.number).padStart(4,'0')}</span>
                <span class="chapter-title">${esc(c.title)}</span>
            </a>
        `).join('')
        :`<p class="chapter-empty">No chapters match that search.</p>`;
}

/* CHAPTER FORMATTING */
function prose(raw){
    return raw
        .replace(/^Chapter\s+\d+\s*\r?\n?/i,'')
        .split(/\r?\n\s*\r?\n/)
        .map(b=>b.trim())
        .filter(Boolean)
        .map(b=>
            /^(\*{3,}|={10,})$/.test(b)
                ?'<p class="scene-break">✦</p>'
                :`<p>${esc(b).replace(/\r?\n/g,'<br>')}</p>`
        )
        .join('');
}

/* TEXT ALIGNMENT */
function nextAlign(){
    preferences.align=preferences.align==='center'
        ?'left'
        :preferences.align==='left'
            ?'justify'
            :'center';

    settings();

    let content=document.querySelector('.chapter-prose');
    let button=document.querySelector('#reader-align');

    if(content){
        content.className=`chapter-prose align-${preferences.align}`;
    }

    if(button){
        button.textContent=`Align: ${preferences.align}`;
    }
}

/* CHAPTER READER */
async function reader(n){
    let c=byNumber.get(Number(n));

    if(!c){
        app.innerHTML='<section class="reader"><p class="reader-loader">Chapter not found.</p></section>';
        return;
    }

    app.innerHTML='<section class="reader"><p class="reader-loader">Opening the spellbook…</p></section>';

    try{
        const path=chapterPath(c);
        const response=await fetch(path);

        if(!response.ok){
            throw new Error(`HTTP ${response.status}: ${path}`);
        }

        const raw=await response.text();

        if(!raw.trim()){
            throw new Error('The chapter file is empty.');
        }

        localStorage.setItem('ima-progress',c.number);

        let prev=byNumber.get(Number(c.number)-1);
        let next=byNumber.get(Number(c.number)+1);

        app.innerHTML=`
            <article class="reader">
                <header class="reader-heading">
                    <button class="alignment-button" id="reader-align">Align: ${preferences.align}</button>
                    <p>Volume ${String(c.volume).padStart(2,'0')} · Chapter ${c.number}</p>
                    <h1>${esc(c.title)}</h1>
                </header>

                <div class="chapter-prose align-${preferences.align}">
                    ${prose(raw)}
                </div>

                <nav class="reader-nav">
                    ${prev
                        ?`<a href="${href(prev.number)}">← Ch. ${prev.number}<br>${esc(prev.title)}</a>`
                        :'<span></span>'}

                    ${next
                        ?`<a href="${href(next.number)}">Ch. ${next.number} →<br>${esc(next.title)}</a>`
                        :''}
                </nav>
            </article>`;

        document.querySelector('#reader-align').onclick=nextAlign;

    }catch(error){
        console.error('Chapter loading error:',error);

        app.innerHTML=`
            <section class="reader">
                <p class="reader-loader">This chapter could not be loaded.</p>
                <p class="chapter-empty">${esc(error.message)}</p>
                <p>Expected file: <code>${esc(chapterPath(c))}</code></p>
                <a class="button" href="#library">Return to library</a>
            </section>`;
    }
}

/* ROUTING */
function route(){
    let r=location.hash.replace(/^#/,'')||'home';

    r.startsWith('read/')
        ?reader(r.split('/')[1])
        :r==='library'
            ?library()
            :home();

    window.scrollTo({top:0,behavior:'instant'});
}

/* APPLICATION STARTUP */
async function boot(){
    settings();

    document.querySelector('#settings-button').onclick=()=>{
        dialog.showModal();
    };

    fontSize.oninput=e=>{
        preferences.fontSize=e.target.value;
        settings();
    };

    readingWidth.oninput=e=>{
        preferences.width=e.target.value;
        settings();
    };

    themeSelect.onchange=e=>{
        preferences.theme=e.target.value;
        settings();
    };

    try{
        const response=await fetch('content/chapters.json');

        if(!response.ok){
            throw new Error(`Catalogue HTTP ${response.status}`);
        }

        catalogue=await response.json();

        if(!Array.isArray(catalogue)){
            throw new Error('Invalid chapter catalogue format.');
        }

        byNumber=new Map(
            catalogue.map(c=>[Number(c.number),c])
        );

        if(byNumber.size!==catalogue.length){
            throw new Error('Duplicate chapter numbers detected.');
        }

        console.log(`Axiom Archive: ${catalogue.length} chapters loaded.`);

        route();
        window.onhashchange=route;

    }catch(error){
        console.error('Archive loading error:',error);

        app.innerHTML=`
            <section class="hero">
                <div>
                    <div class="eyebrow">Content loading error</div>
                    <h1>Infinite Mage</h1>
                    <p>Could not load the chapter catalogue.</p>
                    <p>${esc(error.message)}</p>
                </div>
            </section>`;
    }
}

boot();
