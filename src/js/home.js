// const { name } = require("ejs");

const today = new Date();
const isoDate = today.toISOString().split("T")[0];
var alllistdata;
function addtoli(data, watchlistContainer) {
  data.forEach((item) => {
    // 创建 li 元素
    const li = document.createElement("li");
    li.className = "watchlist-item";

    // 创建内容部分
    const contentDiv = document.createElement("div");
    contentDiv.className = "watchlist-item-content";

    const nameDiv = document.createElement("div");
    nameDiv.className = "watchlist-item-name";
    nameDiv.textContent = item.股票名称;

    const codeDiv = document.createElement("div");
    codeDiv.className = "watchlist-item-code";
    codeDiv.textContent = item.code;

    contentDiv.appendChild(nameDiv);
    contentDiv.appendChild(codeDiv);
    const priceDiv = document.createElement("div");
    priceDiv.className = "watchlist-item-price";
    priceDiv.textContent = Number.isFinite(item.最新价) ? item.最新价 : "停牌"; // 示例数据，可替换成真实行情

    priceDiv.style.color =
      item.涨跌幅 >= 0 ? (item.涨跌幅 > 0 ? "red" : "white") : "green";

    const changeDiv = document.createElement("div");
    changeDiv.className = "watchlist-item-change";
    changeDiv.textContent = item.涨跌幅;
    changeDiv.style.color =
      item.涨跌幅 >= 0 ? (item.涨跌幅 > 0 ? "red" : "white") : "green";

    const volumeDiv = document.createElement("div");
    volumeDiv.className = "watchlist-item-change";
    volumeDiv.textContent = item.总手 + "万";
    volumeDiv.style.color = "white";

    const turnoverDiv = document.createElement("div");
    turnoverDiv.className = "watchlist-item-change";
    turnoverDiv.textContent = item.换手率 + "%"; // 示例数据
    turnoverDiv.style.color = "white";

    const totalDiv = document.createElement("div");
    totalDiv.className = "watchlist-item-change";
    totalDiv.textContent = item.总市值 + "亿"; // 示例数据
    totalDiv.style.color = "white";
    // 组装元素
    li.appendChild(contentDiv);
    li.appendChild(priceDiv);
    li.appendChild(changeDiv);
    li.appendChild(volumeDiv);
    li.appendChild(turnoverDiv);
    li.appendChild(totalDiv);
    li.onclick = function () {
      getKline(item.code);
      console.log(item.code);
      const infoDiv = document.querySelector(".watchlist-item-info");
      infoDiv.innerHTML = `
          <div class="watchlist-item-name">${item.name}</div>
          <div class="watchlist-item-code">${item.code}</div>
          `;
    };
    // 添加到 ul 中
    watchlistContainer.appendChild(li);
  });
}

function getWatchlist(date) {
  const watchlistContainer = document.querySelector(".watchlist");

  fetch(`/api/watchlist?date=${encodeURIComponent(date)}`)
    .then((response) => response.json())
    .then((data) => {
      // 清空当前内容
      // watchlistContainer.innerHTML = "";
      if (data.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "watchlist-item";
        emptyItem.textContent = "暂无数据";
        watchlistContainer.appendChild(emptyItem);
        return;
      }
      addtoli(data, watchlistContainer);
    })
    .catch((error) => {
      console.error("获取数据失败:", error);
      watchlistContainer.innerHTML = "<li>加载数据出错</li>";
    });
}
document.addEventListener("DOMContentLoaded", () => {
  const alllistContainer = document.querySelector(".alllist");
  fetch("/api/alllist")
    .then((response) => response.json())
    .then((data) => {
      // 清空当前内容
      console.log(data);
      alllistdata = data;
      alllistContainer.innerHTML = "";
      if (data.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "watchlist-item";
        emptyItem.textContent = "暂无数据";
        alllistContainer.appendChild(emptyItem);
        return;
      }
      addtoli(data, alllistContainer);
    })
    .catch((error) => {
      console.error("读取 CSV 文件出错:", error);
      alllistContainer.innerHTML = "<li>加载数据出错</li>";
    });
});
document.addEventListener("DOMContentLoaded", function () {
  // 获取所有包含按钮的 div（假设按钮在 div 内部）
  const parentDivs = document.getElementsByClassName("watchlist-container");

  // 将 HTMLCollection 转换为数组以便使用 forEach
  // Array.from(parentDivs).forEach((parentDiv) => {
  //   const buttons = parentDiv.getElementsByClassName("add-button");

  //   // 将获取到的按钮 HTMLCollection 转换为数组
  //   Array.from(buttons).forEach((button) => {
  //     button.addEventListener("click", function () {
  //       // 创建新的 div 元素
  //       const watchlistUl = parentDiv.querySelector(".watchlist");
  //       const newLi = document.createElement("li");
  //       newLi.textContent = "这是新添加的 div";
  //       newLi.className = "watchlist-item";
  //       // 将新 div 插入到父 div 中
  //       watchlistUl.appendChild(newLi);
  //     });
  //   });
  // });
  const toggleBtn = document.getElementById("toggleSidebar");
  toggleBtn.addEventListener("click", function () {
    const watchlistoutside = document.querySelector(
      ".watchlist-container-container"
    );
    watchlistoutside.classList.toggle("hidden");
    toggleBtn.textContent = watchlistoutside.classList.contains("hidden")
      ? "›"
      : "‹";
    console.log(watchlistoutside.classList);
  });

  getWatchlist("2025-06-12");
});
function calculateMA(dayCount, data) {
  var result = [];
  for (var i = 0; i < data.length; i++) {
    if (i < dayCount - 1) {
      result.push("-"); // 如果数据不足，则设置为'-'
    } else {
      var sum = 0;
      for (var j = 0; j < dayCount; j++) {
        sum += +data[i - j][1]; // 这里用收盘价计算均线，[1]对应收盘价
      }
      result.push(sum / dayCount); // 转换为数值
    }
  }
  return result;
}

// 设置要显示的均线周期
var maPeriods = [5, 10, 20, 30, 60, 120, 250];
var colors = [
  "#007bff",
  "#28a745",
  "#dc3545",
  "#ffc107",
  "#6c757d",
  "#17a2b8",
  "#ff7f50",
];
// 生成每个周期的均线数据

var myChart = echarts.init(document.getElementById("klineChart"));

function getKline(code) {
  fetch(`/api/kline?code=${code}`)
    .then((response) => response.json())
    .then((data) => {
      data = data.data;
      myChart.setOption({}, true);
      var option = {
        legend: {
          data: ["K线", "成交量"],
        },
        grid: [
          {
            left: "0%", // 左边距（可以是百分比或像素值）
            right: "0%", // 右边距
            bottom: "25%", // 增大下边距，为下方图表留出空间
            top: "2%", // 上边距
            containLabel: true, // 确保包含坐标轴标签
          },
          {
            left: "0%", // 左边距（可以是百分比或像素值）
            right: "0%", // 右边距
            top: "80%", // 调整上边距，控制下方图表位置
            bottom: "5%", // 下边距
            containLabel: true, // 确保包含坐标轴标签
          },
        ],
        dataZoom: [
          {
            type: "slider", // 滑动条型 dataZoom
            start: 100 * (1 - 100 / data.length), // 默认显示区域起始百分比
            end: 100, // 默认显示区域结束百分比
            xAxisIndex: [0, 1], // 应用于两个 x 轴
          },
          {
            type: "inside", // 内部型 dataZoom，允许通过鼠标滚轮和拖拽进行缩放和平移
            start: 0, // 内部显示区域起始百分比
            end: 100,
            xAxisIndex: [0, 1],
          },
        ],
        tooltip: {
          trigger: "axis",
          axisPointer: {
            type: "cross",
          },
          formatter: function (params) {
            const date = params[0].name;
            let kLineData;
            let volumeData;

            // 遍历 params 区分 K 线图和成交量数据
            params.forEach((param) => {
              if (param.seriesName === "K 线") {
                kLineData = param.data.value;
              } else if (param.seriesName === "成交量") {
                volumeData = param.data;
              }
            });

            let tooltipContent = `日期: ${date}<br/>`;
            if (kLineData) {
              tooltipContent += `开盘价: ${kLineData[1]}<br/>
              最高价: ${kLineData[3]}<br/>
              最低价: ${kLineData[4]}<br/>
              收盘价: ${kLineData[2]}<br/>`;
            }
            if (volumeData) {
              tooltipContent += `成交量: ${volumeData}<br/>`;
            }
            return tooltipContent;
          },
        },
        backgroundColor: "rgba(0,0,0,0)",
        xAxis: [
          {
            gridIndex: 0,
            type: "category",
            data: data.map((item) => item[0]), // 日期作为 x 轴标签
            scale: true,
            boundaryGap: true,
            axisLabel: { show: false },
            position: "bottom",
          },
          {
            gridIndex: 1,
            type: "category",
            data: data.map((item) => item[0]),
            axisLine: { show: false }, // 隐藏坐标轴线
            axisTick: { show: false }, // 隐藏刻度
            position: "bottom", // 调整为底部
          },
        ],
        yAxis: [
          {
            gridIndex: 0, // 指定关联的 grid
            scale: true,
            splitArea: { show: false },
            name: "价格",
            axisLabel: { color: "rgb(255, 255, 255)" }, // Y轴标签文字颜色
            axisLine: { show: false },
            axisTick: { show: false },
            splitLine: { lineStyle: { color: "#444" } }, // 分割线颜色
            offset: -10,
          },
          {
            gridIndex: 1, // 指定关联的 grid
            scale: true,
            type: "value",
            name: "成交量",
            splitLine: { show: false },
            axisLabel: {
              formatter: (value) => (value / 10000).toFixed(2) + " 万",
            },
            splitNumber: 1,
            offset: -10,
          },
        ],
        series: [
          {
            name: "K 线",
            type: "candlestick",
            yAxisIndex: 0,
            xAxisIndex: 0, // 指定关联的 x 轴
            data: data.map((item) => ({
              name: item[0],
              value: [item[1], item[2], item[3], item[4]],
            })),
          },
          {
            name: "成交量",
            type: "bar",
            yAxisIndex: 1, // 指定使用第二个 y 轴
            xAxisIndex: 1, // 指定关联的 x 轴
            data: data.map((item) => item[5]), // 成交量数据
          },

          ...maPeriods.map(function (period, index) {
            return {
              name: period + "日均线",
              type: "line",
              data: calculateMA(period, data),
              smooth: true,
              symbol: "none",
              lineStyle: {
                width: 1,
                color: colors[index],
              },
            };
          }),
        ],
      };

      // 使用配置项显示图表
      myChart.setOption(option);
      myChart.on("click", function (params) {
        console.log(params.name);
      });

      window.addEventListener("resize", function () {
        // 调用 resize 方法重新调整图表尺寸
        myChart.resize();
      });
    })
    .catch((error) => console.error("读取 CSV 文件出错:", error));
}
const watchbtn = document.querySelector(".watchbtn");
const allbtn = document.querySelector(".allbtn");

allbtn.addEventListener("click", () => {
  const watchlistcontaineroutside = document.querySelector(
    ".watchlist-container-outside"
  );
  watchlistcontaineroutside.style.display = "none";
  const alllistcontaineroutside = document.querySelector(
    ".alllist-container-outside"
  );
  alllistcontaineroutside.style.display = "block";
});
watchbtn.addEventListener("click", () => {
  const watchlistcontaineroutside = document.querySelector(
    ".watchlist-container-outside"
  );
  watchlistcontaineroutside.style.display = "block";
  const alllistcontaineroutside = document.querySelector(
    ".alllist-container-outside"
  );
  alllistcontaineroutside.style.display = "none";
});

const table = document.querySelector(".filter-window-table");
const addRowButton = document.querySelector(".filter-window-add-row-button");
const printJsonButton = document.querySelector(
  ".filter-window-print-json-button"
);

const existingDeleteButtons = document.querySelectorAll(
  ".filter-window-delete-row-button"
);
existingDeleteButtons.forEach((button) => {
  button.addEventListener("click", function () {
    const row = this.closest("tr");
    row.remove();
  });
});

addRowButton.addEventListener("click", function () {
  const newRow = table.tBodies[0].insertRow();
  const firstCell = newRow.insertCell();
  const selects = [
    "最新价",
    "换手率",
    "总手",
    "成交额",
    "振幅",
    "市盈率",
    "量比",
    "总市值",
    "市净率",
  ];
  const options = selects
    .map((option) => `<option>${option}</option>`)
    .join("");
  firstCell.innerHTML = `
                <select class="filter-window-form-element">
                    ${options}
                </select>
            `;

  const secondCell = newRow.insertCell();
  secondCell.innerHTML = `
                <select class="filter-window-form-element">
                    <option>=</option>
                    <option><</option>
                    <option>></option>
                </select>
            `;

  const inputCell = newRow.insertCell();
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "请输入值";

  input.classList.add("filter-window-form-element");
  inputCell.appendChild(input);

  const deleteCell = newRow.insertCell();
  const deleteButton = document.createElement("button");
  deleteButton.textContent = "删除";

  deleteButton.classList.add(
    "filter-window-button",
    "filter-window-delete-row-button"
  );
  deleteButton.addEventListener("click", function () {
    const row = this.closest("tr");
    row.remove();
  });
  deleteCell.appendChild(deleteButton);
});

printJsonButton.addEventListener("click", function () {
  const rows = table.tBodies[0].rows;
  const jsonData = {};

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const col1Value = row.cells[0].querySelector(
      ".filter-window-form-element"
    ).value;
    const col2Value = row.cells[1].querySelector(
      ".filter-window-form-element"
    ).value;
    let col3Value = row.cells[2].querySelector(
      ".filter-window-form-element"
    ).value;
    col3Value = Number(col3Value);
    const rowData = {
      condition: col2Value,
      value: col3Value,
    };

    if (jsonData[col1Value]) {
      jsonData[col1Value].push(rowData);
    } else {
      jsonData[col1Value] = [rowData];
    }
  }
  // const params = {
  //   总市值: [{ value: 60, condition: ">" }],
  //   换手率: [
  //     { value: 5, condition: ">" },
  //     { value: 15, condition: "<" },
  //   ],
  // };
  let filteredData = stockFilter(jsonData);
  const alllist = document.querySelector(".alllist");
  alllist.innerHTML = "";
  addtoli(filteredData, alllist);
});

const filterButton = document.getElementById("filterButton");
const modal = document.querySelector(".filter-window");
const currentDisplay = window.getComputedStyle(modal).display;
filterButton.addEventListener("click", function () {
  if (currentDisplay === "none") {
    modal.style.display = "block";
  } else {
    modal.style.display = "none";
  }
});
const closebtn = document.querySelector(".close");
closebtn.addEventListener("click", function () {
  modal.style.display = "none";
});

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

getKline("sz002915");
