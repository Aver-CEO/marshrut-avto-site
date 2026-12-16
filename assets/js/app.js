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
$('.demo').textContent=demo.label;
if($('.legal')){
  const article=$('article');
  article.append(make('p',demo[document.body.id]),make('p',demo.before),make('h2','Шаблон реквизитов'));
  fields(article);
}else{
  $('footer p').textContent=brand+' - '+demo.notice+'.';
  fields($('footer details'));
  const menu=$('#menu'),burger=$('#burger'),modal=$('#car');
  menu.append($('nav').cloneNode(true),$('header .btn').cloneNode(true));
  burger.onclick=()=>{
    burger.setAttribute('aria-expanded','true');
    menu.showModal();
  };
  menu.onclose=()=>burger.setAttribute('aria-expanded','false');
  for(const dialog of [menu,modal]){
    dialog.onclick=e=>{
      if(e.target.closest('a,.close'))dialog.close();
      else if(e.target===dialog){
        const b=dialog.getBoundingClientRect();
        if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
      }
    };
  }
  $('h1 span').textContent=site.title;
  $('h1 em').textContent=site.accent;
  $('.lead p').textContent=site.description+'.';
  for(const [id,[heading,desc]] of Object.entries(site.sections)){
    $('#'+id+' h2').textContent=heading;
    if(desc)$('#'+id+' .intro p').textContent=desc+'.';
  }
  function choose(container,index){
    all(container+' button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function slide(i){
    const img=$('.scene img');
    const {hero,alt,smallWidth,heroWidth}=countries[site.coverOrder[i]];
    img.alt=alt;
    img.srcset=path(hero+'-sm')+' '+smallWidth+'w, '+path(hero)+' '+heroWidth+'w';
    img.src=path(hero);
    choose('.switch',i);
  }
  site.coverOrder.forEach((index,i)=>{
    const button=make('button');
    button.append(make('span',String(i+1).padStart(2,'0')),countries[index].name);
    button.onclick=()=>slide(i);
    $('.switch').append(button);
  });
  countries.forEach(({name,image,description},i)=>{
    const link=make('a');
    link.href='#catalog';
    link.append(photo(image),make('h3',name),make('p',description+'.'));
    link.onclick=()=>filter(i);
    $('.markets').append(link);
  });
  slide(0);
  $('#catalog .notice').textContent=demo.prices+'. '+demo.photo;
  const picker=$('#picker'),country=$('#country'),bodyType=$('#bodyType'),budget=$('#budget');
  function options(select,items){items.forEach(item=>select.add(new Option(item)))}
  options(country,['Не важно',...countries.map(x=>x.name)]);
  options(bodyType,['Не важно',...new Set(cars.map(x=>x.body))]);
  options($('#city'),site.cities);
  options(budget,[site.anyBudget,...site.budgets.map(([label])=>label)]);
  // Нулевой индекс оставлен для поиска без ограничения цены.
  const bracket=p=>1+site.budgets.findIndex(([,max])=>max===null||p<=max);
  function showCars(parent,items){
    parent.replaceChildren();
    parent.classList.remove('expanded');
    for(const car of items){
      const {name,year,image,price,body}=car;
      const card=make('article'),button=make('button','Подробнее');
      const content=()=>{
        const specs=make('dl');
        for(const [key,val] of [['Год',year],['Страна',countries[car.country].name],['Кузов',body]]){
          const pair=make('div');
          pair.append(make('dt',key),make('dd',val));
          specs.append(pair);
        }
        const priceTag=make('strong',rub(price));
        priceTag.setAttribute('aria-label','Пример цены '+rub(price));
        return [photo(image,'Иллюстрация к карточке '+name),make('h3',name),priceTag,specs];
      };
      button.setAttribute('aria-label','Подробнее о '+name);
      button.onclick=()=>{
        $('#detail').replaceChildren(...content(),make('p',demo.prices+'. '+demo.photo));
        $('#detail h3').id='model';
        $('#car a').onclick=()=>{
          country.selectedIndex=car.country+1;
          bodyType.value=body;
          budget.selectedIndex=bracket(price);
          search();
        };
        modal.showModal();
      };
      card.append(...content(),button);
      parent.append(card);
    }
    if(items.length>3){
      const more=make('button','Показать ещё','more');
      more.type='button';
      more.onclick=()=>{
        parent.classList.add('expanded');
        const next=parent.children[3];
        more.remove();
        next.tabIndex=-1;
        next.focus({preventScroll:true});
        next.scrollIntoView({block:'start'});
      };
      parent.append(more);
    }
  }
  function filter(i){
    choose('.filters',i+1);
    showCars($('#catalog .cards'),cars.filter(c=>i<0||c.country===i));
  }
  ['Все',...countries.map(c=>c.name.replace('Южная ',''))].forEach((text,i)=>{
    const button=make('button',text);
    button.onclick=()=>filter(i-1);
    $('.filters').append(button);
  });
  filter(-1);
  function clear(){
    $('.results p').textContent='';
    showCars($('.results .cards'),[]);
  }
  function search(){
    const matches=cars.filter(c=>(!country.selectedIndex||c.country===country.selectedIndex-1)
      &&(!bodyType.selectedIndex||c.body===bodyType.value)
      &&(!budget.selectedIndex||bracket(c.price)===budget.selectedIndex));
    $('.results p').textContent=matches.length?'Найдено вариантов: '+matches.length+'. '+$('#city').value+'. Доставка не рассчитана. '+demo.prices+'. '+demo.photo:site.empty+'.';
    showCars($('.results .cards'),matches);
  }
  picker.onsubmit=e=>{
    e.preventDefault();
    search();
    $('.results').focus({preventScroll:true});
    if($('.results').getBoundingClientRect().top>innerHeight-220) $('.results').scrollIntoView({block:'start'});
  };
  picker.onreset=picker.onchange=clear;
  $('#cost .notice').textContent=demo.estimate+'.';
  const amounts=site.expenses.map(([label])=>{
    const row=make('label',label),input=make('input');
    input.inputMode='numeric';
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
    $('.meter').replaceChildren();
    $('.legend').replaceChildren();
    if(!ok || !total)return;
    const groups=[
      ['Автомобиль',[0]],['Перевозка',[1,6]],['Платежи и сборы',[2,3]],['Оформление и услуги',[4,5]]
    ];
    groups.forEach(([label,indices])=>{
      const sum=indices.reduce((n,i)=>n+value(amounts[i]),0);
      const percent=100*sum/total;
      const part=make('span');
      part.style.width=percent+'%';
      part.title=label+' '+rub(sum);
      $('.meter').append(part);
      const row=make('div',label);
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
  for(const [id,rows] of Object.entries({trust:site.payments,inspection:site.inspection,process:site.steps})){
    rows.forEach(([name,text],i)=>{
      const row=make('div');
      if(id!=='inspection')row.append(make('span',String(i+1).padStart(2,'0')));
      row.append(make('h3',name),make('p',text+'.'));
      $('#'+id+' .rows').append(row);
    });
  }
  site.questions.forEach(text=>$('aside ul').append(make('li',text)));
  for(const [key,name] of Object.entries(site.pictures)){
    const img=photo(name,key==='final'?'Hyundai IONIQ 5 на горной дороге':'');
    if(key==='final'){
      img.sizes='(min-width:760px) 55vw,100vw';
      img.srcset=path(name+'-sm')+' 840w, '+path(name)+' 1550w';
    }
    $('#'+key+' .picture').append(img);
  }
  site.faq.forEach(([question,answer])=>{
    const item=make('details');
    item.append(make('summary',question),make('p',answer+'.'));
    $('.questions').append(item);
  });
}
