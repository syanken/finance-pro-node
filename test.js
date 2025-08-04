url='https://yunhq.sse.com.cn:32042/v1/sh1/line/600000?callback=jQuery37105912299032807132_1750478199625&select=time%2Cprice%2Cvolume%2Cavg_price%2Camount%2Chighest%2Clowest&_=1750478199641'
const data=fetch(url).then(res=>res.text()).then(text=>{
  console.log(text);
});
