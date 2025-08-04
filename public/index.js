var currentPage = "home";
const page = document.querySelector(".page");
//生成 8 位随机 ID 的函数
function generateRandomId(){
  const randomId = Math.random().toString(36).substring(2, 10);
  return randomId;
}
// 页面配置
const pages = {
  "home-btn": { name: "home", content: "<div>首页</div>", id: "home-content" },
  "quote-btn": {
    name: "quote",
    id: "quote-content",
  },
  "strategy-btn": {
    name: "strategy",
    id: "strategy-content",
  },
  "backtest-btn": {
    name: "backtest",
    id: "backtest-content",
  },
};

// 封装切换页面的函数
function switchPage(buttonId) {
  const { name, id } = pages[buttonId];

  if (currentPage === name) {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    return;
  }
  currentPage = name;
  // page.innerHTML = content;
  const contents = document.querySelectorAll(".page-content");
  contents.forEach((content) => {
    content.classList.remove("active");
  });
  const headerButtons = document.querySelectorAll(".header-btn");
  headerButtons.forEach((button) => {
    button.classList.remove("active");
  });
  document.getElementById(id).classList.add("active");
  document.getElementById(buttonId).classList.add("active");
}

// 动态绑定事件监听器
Object.keys(pages).forEach((buttonId) => {
  document.getElementById(buttonId).addEventListener("click", () => {
    switchPage(buttonId);
  });
});

const market_category = ["A股", "港股", "美股", "期货", "加密货币", "外汇"];

// 页面加载完成后执行
document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("strategy-content").classList.add("active");
  document.getElementById("strategy-btn").classList.add("active");
  document.getElementById("market-container").innerHTML = market_category
    .map((market) => {
      return `<div class="market-item">${market}</div>`;
    })

    .join("");
});
// 策略列表示例

