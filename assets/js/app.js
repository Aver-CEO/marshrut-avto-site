'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const {brand,demo,countries,cars} = site;
const number = value => value.toLocaleString('ru-RU');
const rub = value => number(value)+' ₽';
const path = name => 'assets/images/'+name+'.webp';
function make(tag,text='',cls=''){
  const el=document.createElement(tag);
  el.textContent=text;
  el.className=cls;
  return el;
}
function photo(name,alt=''){
  const img=make('img');
  img.loading='lazy';
  img.alt=alt;
  img.src=path(name);
  return img;
}
function fields(parent){
  demo.legal.forEach(key=>parent.append(make('p',key+' - [заполнить]')));
}
all('[data-brand]').forEach(el=>el.textContent=brand);
all('.demo').forEach(el=>el.textContent=demo.label);
if($('.legal')){
  const article=$('article');
  article.append(make('p',demo[document.body.id]),make('p',demo.before),make('h2','Шаблон реквизитов'));
  fields(article);
}else{
  $('.disclaimer').textContent=brand+'. '+demo.notice;
  fields($('footer details'));
  const menu=$('#menu'),burger=$('#burger'),modal=$('#car');
  menu.append($('header nav').cloneNode(true));
  burger.onclick=()=>{
    burger.setAttribute('aria-expanded','true');
    menu.showModal();
  };
  menu.onclose=()=>burger.setAttribute('aria-expanded','false');
  menu.onclick=e=>{if(e.target===menu||e.target.closest('a,.close'))menu.close()};
  matchMedia('(min-width:1000px)').onchange=e=>{if(e.matches)menu.close()};

  all('h1 span').forEach((line,i)=>line.textContent=site.title[i]);
  $('.lead p').textContent=site.description;
  for(const [id,title] of Object.entries(site.headings))$('#'+id+' h2').textContent=title;
  $('#selection .intro p').textContent=site.selection;
  $('#final p').textContent=site.final;
  $('#process p').textContent=site.routeNote;
  for(const [id,[image,alt]] of Object.entries(site.pictures))$('#'+id+' figure').append(photo(image,alt));
  function choose(container,index){
    all(container+' button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function slide(i){
    const {hero,alt,model}=countries[site.coverOrder[i]];
    $('.hero source').srcset=path(hero+'-mobile');
    $('.hero img').src=path(hero);
    $('.hero img').alt=alt;
    $('.hero').dataset.photo=hero;
    $('#caption').textContent=model;
    choose('.switch',i);
  }
  site.coverOrder.forEach((index,i)=>{
    const button=make('button',countries[index].name);
    button.onclick=()=>slide(i);
    $('.switch').append(button);
  });
  slide(0);

  const picker=$('#picker'),country=$('#country'),bodyType=$('#bodyType'),budget=$('#budget'),city=$('#city');
  const catalog=$('#catalog'),grid=$('#cars'),more=$('.more'),summary=$('.summary');
  const mobile=matchMedia('(max-width:759px)');
  const bracket=price=>1+site.budgets.findIndex(([,max])=>max===null||price<=max);
  function options(select,items){items.forEach(item=>select.add(new Option(item)))}
  options(country,['Любая страна',...countries.map(x=>x.name)]);
  options(bodyType,['Любой кузов',...new Set(cars.map(x=>x.body))]);
  options(city,['Не указан',...site.cities]);
  options(budget,[site.anyBudget,...site.budgets.map(([label])=>label)]);
  $('#catalog .notice').textContent=demo.prices+' '+demo.photo;
  function specs(car){
    const list=make('dl');
    for(const [name,value] of [['Страна покупки',countries[car.country].name],['Год',car.year],['Кузов',car.body]]){
      const row=make('div');
      row.append(make('dt',name),make('dd',value));
      list.append(row);
    }
    return list;
  }
  function card(car){
    const article=make('article'),info=make('div','','info');
    const link=make('a','Изучить автомобиль','study');
    link.href='#auto-'+car.image;
    link.setAttribute('aria-label','Изучить автомобиль '+car.name);
    link.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      history.pushState({dossier:true},'',link.hash);
      openFile(car);
    };
    info.append(make('h3',car.name),specs(car),make('strong',rub(car.price)),link);
    article.append(photo(car.image,car.name),info);
    return article;
  }
  let matches=cars;
  function render(expand=false){
    const partial=mobile.matches&&!expand&&matches.length>3;
    grid.replaceChildren(...matches.slice(0,partial?3:matches.length).map(card));
    more.hidden=!partial;
    grid.classList.toggle('grouped',matches.length>=3);
  }
  more.onclick=()=>{
    render(true);
    const next=grid.children[3];
    next.tabIndex=-1;
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'start'});
  };
  mobile.onchange=()=>render();
  function search(showSummary=true){
    matches=cars.filter(c=>(!country.selectedIndex||c.country===country.selectedIndex-1)
      &&(!bodyType.selectedIndex||c.body===bodyType.value)
      &&(!budget.selectedIndex||bracket(c.price)===budget.selectedIndex));
    choose('.filters',country.selectedIndex);
    render();
    summary.replaceChildren();
    if(!showSummary)return;
    let message=matches.length?'Найдено моделей: '+matches.length+'.':site.empty;
    if(budget.selectedIndex)message+=' '+budget.value+'.';
    if(bodyType.selectedIndex)message+=' '+bodyType.value+'.';
    if(city.selectedIndex)message+=' '+city.value+'. Доставка не рассчитана.';
    const reset=make('button','Сбросить фильтры','link');
    reset.onclick=()=>{picker.reset();catalog.focus({preventScroll:true})};
    summary.append(make('p',message),reset);
  }
  ['Все',...countries.map(c=>c.name.replace('Южная ',''))].forEach((label,index)=>{
    const button=make('button',label);
    button.onclick=()=>{
      country.selectedIndex=index;
      $('#pickerState').textContent='';
      search(index!==0||budget.selectedIndex||bodyType.selectedIndex||city.selectedIndex);
    };
    $('.filters').append(button);
  });
  picker.onsubmit=e=>{
    e.preventDefault();
    picker.setAttribute('aria-busy','true');
    $('#pickerState').textContent='Подбираем модели…';
    requestAnimationFrame(()=>{
      search();
      picker.removeAttribute('aria-busy');
      $('#pickerState').textContent='';
      catalog.focus({preventScroll:true});
      catalog.scrollIntoView();
    });
  };
  picker.onchange=()=>{$('#pickerState').textContent=''};
  picker.onreset=()=>{
    matches=cars;
    render();
    choose('.filters',0);
    summary.replaceChildren();
    $('#pickerState').textContent='Параметры сброшены. В каталоге снова все модели.';
  };
  search(false);

  // Адрес досье работает при прямом открытии и при переходах назад и вперёд.
  const originalTitle=document.title;
  function openFile(car){
    const detail=$('#detail'),main=make('div','','passport'),notes=make('div','','notes');
    const title=make('h2',car.name);
    title.id='model';
    main.append(make('p','Автомобильное досье','category'),title,make('p',car.intro),specs(car),
      make('p','Пример стоимости','priceLabel'),make('strong',rub(car.price)));
    const checks=make('ul');
    car.checks.forEach(item=>checks.append(make('li',item)));
    for(const [heading,body] of [['Что влияет на цену',make('p',car.priceNote)],['Что проверить',checks],
      ['Что запросить',make('p',countries[car.country].docs+' '+site.commonDoc)]]){
      const block=make('section');
      block.append(make('h3',heading),body);
      notes.append(block);
    }
    const similar=make('button','Подобрать похожий','btn');
    similar.onclick=()=>{
      country.selectedIndex=car.country+1;
      bodyType.value=car.body;
      budget.selectedIndex=bracket(car.price);
      search();
      history.replaceState(null,'','#selection');
      modal.close();
      document.title=originalTitle;
      country.focus({preventScroll:true});
      $('#selection').scrollIntoView();
    };
    const img=photo(car.image,car.name);
    img.loading='eager';
    detail.replaceChildren(img,main,make('p',demo.dossier+' '+demo.photo,'warning'),notes,similar);
    document.title=car.name+' | '+brand;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  function syncFile(){
    const car=cars.find(c=>location.hash==='#auto-'+c.image);
    if(car)openFile(car);
    else if(modal.open){modal.close();document.title=originalTitle}
  }
  function closeFile(){
    if(history.state?.dossier)history.back();
    else{
      history.replaceState(null,'','#catalog');
      syncFile();
      catalog.focus({preventScroll:true});
      catalog.scrollIntoView();
    }
  }
  modal.oncancel=e=>{e.preventDefault();closeFile()};
  $('#return').onclick=$('#car .close').onclick=closeFile;
  window.addEventListener('popstate',syncFile);
  syncFile();

  for(const [title,text] of site.inspection){
    const block=make('div');
    block.append(make('h3',title),make('p',text));
    $('.rows').append(block);
  }
  $('.caution').textContent=site.caution;
  site.steps.forEach(([name,body])=>{
    const row=make('li');
    row.append(make('h3',name),make('p',body));
    $('#process ol').append(row);
  });
  site.faq.forEach(([question,answer])=>{
    const item=make('details');
    item.append(make('summary',question),make('p',answer));
    $('.questions').append(item);
  });
  $('#cost .notice').textContent=demo.estimate;
  const amounts=site.expenses.map(([label])=>{
    const row=make('label',label),input=make('input');
    input.inputMode='numeric';
    input.setAttribute('aria-describedby','invalid');
    input.autocomplete='off';
    input.onfocus=()=>input.select();
    input.oninput=calculate;
    input.onblur=()=>{if(valid(input))input.value=number(value(input))};
    row.append(input);
    $('#expenses').append(row);
    return input;
  });
  const digits=input=>input.value.replace(/[ \u00a0\u202f]/g,'');
  const value=input=>Number(digits(input));
  const valid=input=>/^\d{1,8}$/.test(digits(input));
  function calculate(){
    amounts.forEach(input=>input.setAttribute('aria-invalid',String(!valid(input))));
    const ok=amounts.every(valid);
    const total=ok?amounts.reduce((sum,input)=>sum+value(input),0):0;
    $('#cost [role=alert]').textContent=ok?'':'Введите целое число от 0 до 99 999 999 без знаков. Максимум 8 цифр.';
    $('output').textContent=ok?rub(total):'Проверьте суммы';

    $('.legend').replaceChildren();
    if(!ok || !total)return;
    site.groups.forEach(([label,indices])=>{
      const sum=indices.reduce((n,i)=>n+value(amounts[i]),0);
      const percent=100*sum/total;
      const row=make('div',label);
      row.append(make('span',rub(sum)));
      row.append(make('b',percent.toLocaleString('ru-RU',{maximumFractionDigits:1})+'%'));
      row.title=rub(sum);
      $('.legend').append(row);
    });
  }
  function restore(){
    amounts.forEach((el,i)=>el.value=number(site.expenses[i][1]));
    calculate();
  }
  $('#restore').onclick=restore;
  restore();
}
