const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const { json } = require("stream/consumers");
const app = express();
const port = 3000;
const fs = require("fs").promises;

// 设置视图模板引擎为 EJS
app.set("view engine", "ejs");
// 设置模板文件所在目录（默认就是 ./views）
app.set("views", "./views");
app.use(express.static(path.join(__dirname, "public")));
app.use(express.static(path.join(__dirname, "src")));

const db = new sqlite3.Database("db/database.db", (err) => {
  if (err) {
    console.error("无法连接到数据库:", err.message);
  } else {
    console.log("✅ 成功连接到 SQLite 数据库。");
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
  // res.sendFile(path.join(__dirname,'views','home.html'))
  // const tradepairs = [
  //   ["BNBUSDT", 114.54],
  //   ["BTCUSDT", 114.54],
  //   ["ETHUSDT", 114.54],
  // ];
  // res.render("home", { tradepairs: tradepairs });
});

app.get("/about", (req, res) => {
  res.send("about");
});

app.get("/user/:id", (req, res) => {
  res.send(`User ID: ${req.params.id}`);
});
var table;

app.get("/api/alllist", async (req, res) => {
  let sql = "SELECT * FROM codelist";
  // db.all(sql, (err, rows) => {
  //   if (err) {
  //     return res.status(500).json({ error: err.message });
  //   }
  //   res.json(rows);
  // });

  try {
    const rows = await new Promise((resolve, reject) => {
      db.all(sql, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });

    // 连接 rows 和 table
    const joinedData = rows.map((row) => {
      const match = table.find((item) => item["股票代码"] === row.code);
      return { ...row, ...match };
    });
    // console.log(table);
    // 发送连接后的数据
    res.json(joinedData);
  } catch (error) {
    return res.status(500).json(error.message);
  }
});

app.get("/api/watchlist", async (req, res) => {
  const user = "admin";
  const date = req.query.date;
  // console.log(date);
  let sql =
    "SELECT watchlist.user , watchlist.date, codelist.name, watchlist.code FROM watchlist JOIN codelist ON watchlist.code = codelist.code WHERE watchlist.user = ?";
  const params = [user];
  if (date) {
    sql += " AND watchlist.date = ?";
    params.push(date);
  }

  // db.all(sql, params, (err, rows) => {
  //   if (err) {
  //     return res.status(500).json({ error: err.message });
  //   }
  //   res.json(rows);
  // });
  const rows = await new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });

  // 连接 rows 和 table
  const joinedData = rows.map((row) => {
    const match = table.find((item) => item["股票代码"] === row.code);
    return { ...row, ...match };
  });
  // 发送连接后的数据
  res.json(joinedData);
  // console.log(rows);
});

app.get("/api/kline", async (req, res) => {
  try {
    let code = req.query.code;
    let data = [];
    if (code) {
      data = await getStocksKlinesFromWeb(code);
    }
    // 过滤掉包含 NaN 的数据
    data = data.filter((row) => !row.some(Number.isNaN));
    const responseData = {
      name: "111111",
      data: data,
    };

    // 以 JSON 格式发送数据
    res.json(responseData);
  } catch (error) {
    console.error("读取或解析 CSV 文件出错:", error);
    // 发送 500 状态码和错误信息
    res
      .status(500)
      .json({ error: "读取或解析 CSV 文件出错", details: error.message });
  }
});

app.get("/api/minute", async (req, res) => {
  try {
    let code = req.query.code;
    let data = [];
    if (code) {
      data = await downloadStockMinuteKline(code);
    }
    const responseData = {
      name: "222222",
      data: data,
    };

    // 以 JSON 格式发送数据
    res.json(responseData);
  } catch (error) {
    console.error("读取或解析 CSV 文件出错:", error);
    // 发送 500 状态码和错误信息
    res
      .status(500)
      .json({ error: "读取或解析 CSV 文件出错", details: error.message });
  }
});

app.use((req, res, next) => {
  res.status(404).send("404");
  next();
});

app.listen(port, () => {
  console.log(`服务器正在监听 http://localhost:${port}`);
});

async function getCoinsKlines() {
  const csvFilePath = path.resolve(
    __dirname,
    "D:/PycharmProjects/PythonProject/klines/BNBUSDT-1h-2025-02.csv"
  );
  // 读取 CSV 文件内容
  const csvData = await fs.readFile(csvFilePath, "utf8");
  // 解析 CSV 数据
  const rows = csvData.split("\n").slice(1); // 跳过表头
  let data = rows.map((row) => {
    const values = row.split(",");
    const date = new Date(Number(values[0]));

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0"); // 月份从0开始
    const day = String(date.getDate()).padStart(2, "0");
    const hour = String(date.getHours()).padStart(2, "0");
    const datestr = `${year}-${month}-${day}-${hour}:00`;
    return [
      datestr, // 日期
      parseFloat(values[1]), // 开盘价
      parseFloat(values[4]),
      parseFloat(values[3]),
      parseFloat(values[2]),
      parseFloat(values[5]),
    ];
  });
  return data;
}

async function getStocksKlines(code) {
  const csvFilePath = path.resolve(
    __dirname,
    `D:/PycharmProjects/PythonProject/klines/${code}.csv`
  );
  // 读取 CSV 文件内容
  const csvData = await fs.readFile(csvFilePath, "utf8");
  // 解析 CSV 数据
  const rows = csvData.split("\n").slice(1); // 跳过表头
  let data = rows.map((row) => {
    const values = row.split(",");
    return [
      values[0], // 日期
      parseFloat(values[1]), // 开盘价
      parseFloat(values[2]),
      parseFloat(values[4]),
      parseFloat(values[3]),
      parseFloat(values[5]),
    ];
  });
  return data;
}

async function getStocksKlinesFromWeb(code) {
  url =
    "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" +
    code +
    ",day,,,640,qfq";
  const response = await fetch(url);
  let data = await response.text();
  data = JSON.parse(data)["data"][code]["qfqday"];
  // console.log(data);
  return data;
}
var l = {
  f2: "最新价",
  f3: "涨跌幅",
  f4: "涨跌额",
  f5: "总手",
  f6: "成交额",
  f7: "振幅",
  f8: "换手率",
  f9: "市盈率",
  f10: "量比",
  f11: "5分钟涨跌幅",
  f12: "股票代码",
  f13: "市场",
  f14: "股票名称",
  f15: "最高价",
  f16: "最低价",
  f17: "开盘价",
  f18: "昨收",
  f20: "总市值",
  f21: "流通市值",
  f22: "涨速",
  f23: "市净率",
  f24: "60日涨跌幅",
  f25: "年初至今涨跌幅",
  f26: "上市日期",
  f28: "昨日结算价",
  f30: "现手",
  f31: "买入价",
  f32: "卖出价",
  f33: "委比",
  f34: "外盘",
  f35: "内盘",
  f36: "人均持股数",
  f37: "净资产收益率(加权)",
  f38: "总股本",
  f39: "流通股",
  f40: "营业收入",
  f41: "营业收入同比",
  f42: "营业利润",
  f43: "投资收益",
  f44: "利润总额",
  f45: "净利润",
  f46: "净利润同比",
  f47: "未分配利润",
  f48: "每股未分配利润",
  f49: "毛利率",
  f50: "总资产",
  f51: "流动资产",
  f52: "固定资产",
  f53: "无形资产",
  f54: "总负债",
  f55: "流动负债",
  f56: "长期负债",
  f57: "资产负债比率",
  f58: "股东权益",
  f59: "股东权益比",
  f60: "公积金",
  f61: "每股公积金",
  f62: "主力净流入",
  f63: "集合竞价",
  f64: "超大单流入",
  f65: "超大单流出",
  f66: "超大单净额",
  f69: "超大单净占比",
  f70: "大单流入",
  f71: "大单流出",
  f72: "大单净额",
  f75: "大单净占比",
  f76: "中单流入",
  f77: "中单流出",
  f78: "中单净额",
  f81: "中单净占比",
  f82: "小单流入",
  f83: "小单流出",
  f84: "小单净额",
  f87: "小单净占比",
  f88: "当日DDX",
  f89: "当日DDY",
  f90: "当日DDZ",
  f91: "5日DDX",
  f92: "5日DDY",
  f94: "10日DDX",
  f95: "10日DDY",
  f97: "DDX飘红天数(连续)",
  f98: "DDX飘红天数(5日)",
  f99: "DDX飘红天数(10日)",
  f100: "	行业",
  f101: "	板块领涨股",
  f102: "	地区板块",
  f103: "	备注",
  f104: "	上涨家数",
  f105: "	下跌家数",
  f106: "	平家家数",
  f112: "	每股收益",
  f113: "	每股净资产",
  f114: "	市盈率（静）",
  f115: "	市盈率（TTM）",
  f124: "	当前交易时间",
  f128: "	板块领涨股",
  f129: "	净利润",
  f130: "	市销率TTM",
  f131: "	市现率TTM",
  f132: "	总营业收入TTM",
  f133: "	股息率",
  f134: "	行业板块的成分股数",
  f135: "	净资产",
  f138: "	净利润TTM",
};

async function getAllStockvalue() {
  const total = 5725;
  var table = [];
  for (let i = 1; i < total / 100 + 1; i++) {
    let url =
      "https://push2.eastmoney.com/api/qt/clist/get?np=1&fltt=1&invt=2&fs=m%3A0%2Bt%3A6%2Cm%3A0%2Bt%3A80%2Cm%3A1%2Bt%3A2%2Cm%3A1%2Bt%3A23%2Cm%3A0%2Bt%3A81%2Bs%3A2048&fields=f12%2Cf13%2Cf14%2Cf1%2Cf2%2Cf4%2Cf3%2Cf152%2Cf5%2Cf6%2Cf7%2Cf15%2Cf18%2Cf16%2Cf17%2Cf10%2Cf8%2Cf9%2Cf23%2Cf20&fid=f12&pn=" +
      i +
      "&pz=100&po=0&dect=1";
    const response = await fetch(url);

    let data = await response.text();
    data = JSON.parse(data)["data"]["diff"];
    for (let row of data) {
      table.push(changeName(row));
    }
  }
  // console.log(table);
  return table;
}
function changeName(row) {
  let newrow = {};
  for (let key in row) {
    if (l[key]) {
      newrow[l[key]] = row[key];
    }
  }
  if (newrow["换手率"]) {
    newrow["换手率"] = newrow["换手率"] / 100;
  }
  if (newrow["开盘价"]) {
    newrow["开盘价"] = newrow["开盘价"] / 100;
  }
  if (newrow["昨收"]) {
    newrow["昨收"] = newrow["昨收"] / 100;
  }
  if (newrow["最新价"]) {
    newrow["最新价"] = newrow["最新价"] / 100;
  }
  if (newrow["最高价"]) {
    newrow["最高价"] = newrow["最高价"] / 100;
  }
  if (newrow["最低价"]) {
    newrow["最低价"] = newrow["最低价"] / 100;
  }
  // if (newrow["市场"] == 0) {
  //   newrow["股票代码"] = "sz" + newrow["股票代码"];
  // } else {
  //   newrow["股票代码"] = "sh" + newrow["股票代码"];
  // }
  if (
    newrow["股票代码"].startsWith("00") ||
    newrow["股票代码"].startsWith("30")
  ) {
    newrow["股票代码"] = "sz" + newrow["股票代码"];
  } else if (
    newrow["股票代码"].startsWith("60") ||
    newrow["股票代码"].startsWith("68")
  ) {
    newrow["股票代码"] = "sh" + newrow["股票代码"];
  } else if (
    newrow["股票代码"].startsWith("8") ||
    newrow["股票代码"].startsWith("92") ||
    newrow["股票代码"].startsWith("43")
  ) {
    newrow["股票代码"] = "bj" + newrow["股票代码"];
  }
  if (newrow["涨跌幅"]) {
    newrow["涨跌幅"] = newrow["涨跌幅"] / 100;
  }
  if (newrow["总市值"]) {
    newrow["总市值"] = (newrow["总市值"] / 100000000).toFixed(2);
  }
  if (newrow["总手"]) {
    newrow["总手"] = (newrow["总手"] / 10000).toFixed(2);
  }
  return newrow;
}

async function downloadStockHistoryKline({
  code,
  interval = "day",
  startdate = "",
  enddate = "",
  adjust = "qfq",
  all = 0,
} = {}) {
  /**
   * 下载指定股票的历史 K 线数据
   * 接口来源腾讯
   * 仅支持上交所和深交所
   * @param {string} code - 股票代码，上交所代码以 "sh" 开头，例如 "sh600000"，深交所代码以 "sz" 开头，例如 "sz000001"
   * @param {string} interval - 时间间隔，可选值为 "day"（日 K 线）、"week"（周 K 线）、"month"（月 K 线）
   * @param {string} startdate - 开始日期，格式为 "YYYY-MM-DD"，例如 "2017-12-01"
   * @param {string} enddate - 结束日期，格式为 "YYYY-MM-DD"，例如 "2017-12-01"
   * @param {string} adjust - 复权类型，可选值为 "qfq"（前复权）、"hfq"（后复权）、"raw"/""（不复权）
   * @param {string} all - 是否返回所有 K 线数据，可选值为 "1"（返回所有 K 线数据）、"0"（返回最近 640 个 K 线数据）
   * @returns {Promise<Array>} - 包含 K 线数据的数组，每个元素为一个对象，包含日期、开盘价、收盘价、最高价、最低价、成交量等字段
   */
  if (adjust == "raw") {
    adjust = "";
  }
  if (startdate || enddate) {
    all = 0;
  }
  let url = `https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=${code},${interval},${startdate},${enddate},640,${adjust}`;
  let data = [];
  if (all == 1) {
    const date = new Date();
    let year = date.getFullYear();
    while (true) {
      let startdate = year - 1 + "-01-01";
      let enddate = year + "-12-31";
      const response = await downloadStockHistoryKline({
        code: code,
        startdate: startdate,
        enddate: enddate,
        all: 0,
      });
      if (response.length > 0) {
        data = response.concat(data);
        year = year - 2;
      } else {
        break;
      }
    }
  } else {
    const response = await fetch(url);
    let res = await response.text();
    data = JSON.parse(res)["data"][code];
    if (adjust + "day" in data) {
      data = data[adjust + "day"];
    } else {
      data = data["day"];
      console.log(data);
    }
  }
  if (!data) return [];
  return data;
}

async function downloadStockMinuteKline(code, days = 1) {
  let interval = "minute";
  if (days === 5) {
    interval = "day";
  }
  const url = `https://web.ifzq.gtimg.cn/appstock/app/${interval}/query?code=${code}`;
  const response = await fetch(url);
  let data = await response.text();

  data = JSON.parse(data)["data"][code].data.data;
  data = data.map((item) => {
    item = item.split(" ");
    item[0] = item[0].slice(0,2)+':'+item[0].slice(2);
    return item;
  });
  console.log(data);
  return data;
}

const startApp = async () => {
  table = await getAllStockvalue(); //前一日全体数据
  console.log(table);
  // return;
  // for (let row of table) {
  //   const code = row["股票代码"];
  //   console.log(`正在处理：${code}`);

  // 下载数据

  //   const csvFilePath = `./data/${code}.csv`;
  //   try {
  //     await fs.access(csvFilePath, fs.constants.F_OK);
  //     console.log(`${csvFilePath} 文件已存在`);
  //     // 这里可以添加文件存在时的处理逻辑，例如跳过保存操作
  //     continue;
  //   } catch (error) {
  //     // 文件不存在，继续执行保存操作
  //     if (error.code === "ENOENT") {
  //       console.log(`${csvFilePath} 文件不存在，准备保存`);
  //     } else {
  //       console.error(`检查 ${csvFilePath} 文件是否存在时出错:`, error);
  //       continue;
  //     }
  //   }

  //   const data = await downloadStockHistoryKline({
  //     code: code,
  //     all: 1,
  //   });

  //   if (data.length === 0) {
  //     console.log(code + "出错");
  //     continue;
  //   }
  //   await fs.mkdir("./data", { recursive: true });

  //   // 将数据转换为 CSV 格式
  //   const headers = ["日期", "开盘价", "收盘价", "最高价", "最低价", "成交量"];
  //   const csvContent = [
  //     headers.join(","),
  //     ...data.map((row) => row.map((value) => `${value}`).join(",")),
  //   ].join("\n");

  //   // 保存为 CSV 文件
  //   try {
  //     await fs.writeFile(csvFilePath, csvContent, "utf8");
  //     console.log(`已保存 ${code} 的 K 线数据到 ${csvFilePath}`);
  //   } catch (error) {
  //     console.error(`保存 ${code} 的 CSV 文件时出错:`, error);
  //   }
  // }
};
startApp();
