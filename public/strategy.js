// 随机生成id
function generateRandomId() {
  const randomId = Math.random().toString(36).substring(2, 10);
  return randomId;
}
// 初始化代码编辑器
var editor = ace.edit("code_editor");
// 品种策略列表
var strategy_selected_mode = "variety";
var varietystrategylist = [
  {
    id: generateRandomId(),
    name: "MACD buy point",
    profit: 100,
    date: "2020-10-12",
    content:
      "1. 当MACD线与信号线交叉时，买入信号产生。\n2. 买入信号产生后，等待MACD线再次与信号线交叉，形成卖出信号。",
  },
  {
    id: generateRandomId(),
    name: "kdj buy point",
    profit: 10,
    date: "2022-10-12",
    content: "1.",
  },
  {
    id: generateRandomId(),
    name: "boll buy point",
    profit: 1,
    date: "2024-10-12",
    content: "1. 当价格跌破布林线时，买入信号产生。",
  },
  {
    id: generateRandomId(),
    name: "",
    profit: "",
    date: "",
    content: "1",
  },
];
// 回测策略列表
var backteststrategylist = [
  {
    id: generateRandomId(),
    name: "回测策略1",
    profit: 100,
    date: "2020-10-12",
    content: "1. 回测策略1的内容",
  },
];
// 回测股票列表
var stock_list = [
  {
    name: "发达集团",
    code: "888888",
    price: "30.50",
    change: "+1.2%",
    volume: "120万",
    turnover: "10%",
    amount: "120万",
  },
  {
    name: "豪丸科技",
    code: "168888",
    price: "30.50",
    change: "+1.2%",
    volume: "120万",
    turnover: "11%",
    amount: "120万",
  },
];
// 策略列表渲染
var item_list = [];
const strategy_list = document.getElementById("strategy-list");
function creatlist(item) {
  if (document.getElementById("man-strategy-btn").value == "off") {
    style = "display:none";
  } else {
    style = "display:block";
  }
  const obj = document.createElement("div");
  obj.classList.add("strategy-list-item");
  obj.innerHTML = `<div class="strategy-list-item-upper-container">
                    <div class="strategy-list-item-name">
                        ${item.name}
                    </div>
                    <div class="strategy-list-item-profit">
                        ${item.profit}%
                    </div>
                    <div class="strategy-list-item-operator-btn fp-btn">
                        编辑
                    </div>
                    <div class="strategy-list-item-remove-btn fp-btn" value="${item.id}" style="${style}">
                        删除
                    </div>
                </div>
                <div class="strategy-list-item-content">
                    ${item.content}
                </div>`;
  strategy_list.appendChild(obj);
  item_list.push({ obj: obj, id: item.id });
  obj.addEventListener("click", (e) => {
    if (e.target.classList.contains("strategy-list-item-remove-btn")) {
      if (strategy_selected_mode === "variety") {
        varietystrategylist = varietystrategylist.filter((_item) => {
          return item.id !== _item.id;
        });
        strategy_list.innerHTML = "";
        varietystrategylist.map((_item) => creatlist(_item));
      } else {
        backteststrategylist = backteststrategylist.filter((_item) => {
          return _item.id !== item.id;
        });
        strategy_list.innerHTML = "";
        backteststrategylist.map((_item) => creatlist(_item));
      }
    }
  });
}

document.querySelector(".close-open-btn").addEventListener("click", (e) => {
  const container = document.getElementById("strategy-selector-container");
  if (container.style.display === "none") {
    container.style.display = "block";
    e.target.innerHTML = "❮";
  } else {
    container.style.display = "none";
    e.target.innerHTML = "❯";
  }
});
const strategy_result_list = document.getElementById("strategy-result-list");
const params = {
  总市值: [{ value: 60, condition: ">" }],
  换手率: [
    { value: 5, condition: ">" },
    { value: 15, condition: "<" },
  ],
};
var scrolls = document.getElementById('strategy-result-list').getElementsByClassName("scrollable-col");
document.getElementById("apply-btn").addEventListener("click", () => {
  const filteredData = stockFilter(params);
  addtoli(filteredData, strategy_result_list);
  scrolls = document.getElementById('strategy-result-list').getElementsByClassName("scrollable-col");
  Array.from(scrolls).forEach((item) => {
    item.addEventListener("scroll", (e) => {
      Array.from(scrolls).forEach((r) => {
        if (r !== e.target) {
          r.scrollLeft = e.target.scrollLeft;
        }
      });
    });
  });
});
//same function in charts.js
function addtoli(data, container) {
  container.innerHTML = "";
  data.map((item) => {
    const li = document.createElement("div");
    li.className = "row-container row-item";
    const inner = `
                <div class="name-code-container">
                    <div style="font-size:14px;">${item.股票名称}</div>
                    <div style="font-size:10px;">${item.code}</div>
                </div>
                <div class="scrollable-col">
                  <div class="inner" style="color: ${
                    item.涨跌幅 >= 0
                      ? item.涨跌幅 > 0
                        ? "red"
                        : "white"
                      : "green"
                  }">${
      Number.isFinite(item.最新价) ? item.最新价 : "停牌"
    }</div>
                    <div class="inner" style="color: ${
                      item.涨跌幅 >= 0
                        ? item.涨跌幅 > 0
                          ? "red"
                          : "white"
                        : "green"
                    }">${item.涨跌幅}</div>
                    <div class="inner">${item.总手 + "万"}</div>
                    <div class="inner">${item.换手率 + "%"}</div>
                    <div class="inner">${item.总市值 + "亿"}</div>
                </div>
            `;
    li.innerHTML = inner;
    container.appendChild(li);
    li.onclick = function () {
      getKline(item.code);
      console.log(item.code);
      const infoDiv = document.querySelector(".watchlist-item-info");
      infoDiv.innerHTML = li.innerHTML;
    };
  });
}
//same function in charts.js
function stockFilter(params) {
  const filteredData = alllistdata.filter((r) => {
    let allConditionsMet = false;
    for (let key in params) {
      for (let valuelist of params[key]) {
        // const { condition, value } = valuelist;
        const condition = valuelist["condition"];
        const value = valuelist["value"];
        if (condition === "=") {
          allConditionsMet = r[key] === value;
        } else if (condition === "<") {
          allConditionsMet = r[key] < value;
        } else if (condition === ">") {
          allConditionsMet = r[key] > value;
        }
        if (!allConditionsMet) {
          break;
        }
      }
      if (!allConditionsMet) {
        break;
      }
    }
    return allConditionsMet;
  });
  console.log(filteredData);
  return filteredData;
}

document.addEventListener("DOMContentLoaded", function () {
  // 策略选择器按钮

  const strategy_selector_variety_btn = document.getElementById(
    "strategy-selector-variety-btn"
  );
  const strategy_selector_backtest_btn = document.getElementById(
    "strategy-selector-backtest-btn"
  );
  strategy_selector_variety_btn.addEventListener("click", () => {
    if (strategy_selected_mode != "variety") {
      strategy_selected_mode = "variety";
      strategy_list.innerHTML = "";
      varietystrategylist.map((item) => creatlist(item));
      strategy_selector_variety_btn.classList.remove("fp-btn");
      strategy_selector_variety_btn.classList.add("fp-btn-selected");
      strategy_selector_backtest_btn.classList.remove("fp-btn-selected");
      strategy_selector_backtest_btn.classList.add("fp-btn");
    }
  });
  strategy_selector_backtest_btn.addEventListener("click", () => {
    if (strategy_selected_mode != "backtest") {
      strategy_selected_mode = "backtest";
      strategy_list.innerHTML = "";
      backteststrategylist.map((item) => creatlist(item));
      strategy_selector_variety_btn.classList.remove("fp-btn-selected");
      strategy_selector_variety_btn.classList.add("fp-btn");
      strategy_selector_backtest_btn.classList.add("fp-btn-selected");
      strategy_selector_backtest_btn.classList.remove("fp-btn");
    }
  });
  // 初始化策略列表渲染
  strategy_selector_variety_btn.classList.add("fp-btn-selected");
  varietystrategylist.map((item) => creatlist(item));

  item_list.map((item) => {
    item.obj.addEventListener("click", () => {
      console.log(item.id);
      const strategy = varietystrategylist.find(
        (strategy) => strategy.id === item.id
      );
      // document.getElementById("strategy-des-name-input").value = strategy.name;
      document.getElementById("strategy-des-content-input").value =
        strategy.content;
    });
  });
  //
  document.getElementById("man-strategy-btn").addEventListener("click", (e) => {
    if (e.target.value == "off") {
      e.target.value = "on";
      document
        .querySelectorAll(".strategy-list-item-remove-btn")
        .forEach((btn) => {
          btn.style.display = "block";
        });
    } else {
      e.target.value = "off";
      document
        .querySelectorAll(".strategy-list-item-remove-btn")
        .forEach((btn) => {
          btn.style.display = "none";
        });
    }
  });

  // strategy_result_list.innerHTML = stock_list
  //   .concat(stock_list)
  //   .map((item) => {
  //     return `
  //           <div class="row-container row-item">
  //               <div class="name-code-container">
  //                   <div style="font-size:14px;">${item.name}</div>
  //                   <div style="font-size:10px;">${item.code}</div>
  //               </div>
  //               <div class="scrollable-col">
  //                   <div class="inner">${item.price}</div>
  //                   <div class="inner">${item.change}</div>
  //                   <div class="inner">${item.volume}</div>
  //                   <div class="inner">${item.turnover}</div>
  //                   <div class="inner">${item.amount}</div>
  //               </div>
  //           </div>
  //           `;
  //   })
  //   .join("");

  // const bodyScrolls = document.getElementsByClassName("scrollable-col");
  // Array.from(bodyScrolls).forEach((scrollableCol) => {
  //   scrollableCol.addEventListener("scroll", (e) => {
  //     const allScrollableCols =
  //       document.getElementsByClassName("scrollable-col");
  //     Array.from(allScrollableCols).forEach((item) => {
  //       // 避免滚动自身时重复设置滚动位置
  //       if (item !== e.target) {
  //         item.scrollLeft = e.target.scrollLeft;
  //       }
  //     });
  // });
  // });
});
