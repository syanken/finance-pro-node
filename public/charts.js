const today = new Date();
const isoDate = today.toISOString().split('T')[0];
var alllistdata;
function addtoli(data, container) {
	container.innerHTML = '';
	data.map((item) => {
		const li = document.createElement('div');
		li.className = 'row-container row-item';
		const inner = `
                <div class="name-code-container">
                    <div style="font-size:14px;">${item.股票名称}</div>
                    <div style="font-size:10px;">${item.code}</div>
                </div>
                <div class="scrollable-col">
                  <div class="inner" style="color: ${item.涨跌幅 >= 0 ? (item.涨跌幅 > 0 ? 'red' : 'white') : 'green'}">${Number.isFinite(item.最新价) ? item.最新价 : '停牌'}</div>
                    <div class="inner" style="color: ${item.涨跌幅 >= 0 ? (item.涨跌幅 > 0 ? 'red' : 'white') : 'green'}">${item.涨跌幅}</div>
                    <div class="inner">${item.总手 + '万'}</div>
                    <div class="inner">${item.换手率 + '%'}</div>
                    <div class="inner">${item.总市值 + '亿'}</div>
                </div>
            `;
		li.innerHTML = inner;
		container.appendChild(li);
		li.onclick = function () {
			getKline(item.code);
			console.log(item.code);
			const infoDiv = document.querySelector('.watchlist-item-info');
			infoDiv.innerHTML = li.innerHTML;
		};
	});
}

function getWatchlist(date) {
	const watchlistContainer = document.querySelector('.watchlist');

	fetch(`/api/watchlist?date=${encodeURIComponent(date)}`)
		.then((response) => response.json())
		.then((data) => {
			if (data.length === 0) {
				const emptyItem = document.createElement('li');
				emptyItem.className = 'watchlist-item';
				emptyItem.textContent = '暂无数据';
				watchlistContainer.appendChild(emptyItem);
				return;
			}
			addtoli(data, watchlistContainer);
		})
		.catch((error) => {
			console.error('获取数据失败:', error);
			watchlistContainer.innerHTML = '<li>加载数据出错</li>';
		});
}
function calculateMA(dayCount, data) {
	var result = [];
	for (var i = 0; i < data.length; i++) {
		if (i < dayCount - 1) {
			result.push('-'); // 如果数据不足，则设置为'-'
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

function getKline(code) {
	fetch(`/api/kline?code=${code}`)
		.then((response) => response.json())
		.then((data) => {
			const actualData = data.data;
			updateklineChart(actualData);
		})
		.catch((error) => console.error(error));
}

function getminuate(code) {
	fetch(`/api/minute?code=${code}`)
		.then((response) => response.json())
		.then((data) => {
			const actualData = data.data;
			console.log(actualData);
			updateminuateChart(actualData);
		})
		.catch((error) => console.error(error));
}

const filterwindowtable = document.querySelector('#filter-window-table');
const addRowButton = document.querySelector('.filter-window-add-row-button');
const printJsonButton = document.querySelector('.filter-window-print-json-button');

const existingDeleteButtons = document.querySelectorAll('.filter-window-delete-row-button');
existingDeleteButtons.forEach((button) => {
	button.addEventListener('click', function () {
		const row = this.closest('tr');
		row.remove();
	});
});

addRowButton.addEventListener('click', function () {
	const newRow = filterwindowtable.tBodies[0].insertRow();
	const firstCell = newRow.insertCell();
	const selects = ['最新价', '换手率', '总手', '成交额', '振幅', '市盈率', '量比', '总市值', '市净率'];
	const options = selects.map((option) => `<option>${option}</option>`).join('');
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
	const input = document.createElement('input');
	input.type = 'text';
	input.placeholder = '请输入值';

	input.classList.add('filter-window-form-element');
	inputCell.appendChild(input);

	const deleteCell = newRow.insertCell();
	const deleteButton = document.createElement('button');
	deleteButton.textContent = '删除';

	deleteButton.classList.add('filter-window-button', 'filter-window-delete-row-button');
	deleteButton.addEventListener('click', function () {
		const row = this.closest('tr');
		row.remove();
	});
	deleteCell.appendChild(deleteButton);
});

printJsonButton.addEventListener('click', function () {
	const rows = filterwindowtable.tBodies[0].rows;
	const jsonData = {};

	for (let i = 0; i < rows.length; i++) {
		const row = rows[i];
		const col1Value = row.cells[0].querySelector('.filter-window-form-element').value;
		const col2Value = row.cells[1].querySelector('.filter-window-form-element').value;
		let col3Value = row.cells[2].querySelector('.filter-window-form-element').value;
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
	const alllist = document.querySelector('#alllist');

	addtoli(filteredData, alllist);
});

const filterButton = document.getElementById('filterButton');
const modal = document.querySelector('.filter-window');
const currentDisplay = window.getComputedStyle(modal).display;
filterButton.addEventListener('click', function () {
	if (currentDisplay === 'none') {
		modal.style.display = 'block';
	} else {
		modal.style.display = 'none';
	}
});
const filterClosebtn = document.querySelector('.filterClose');
filterClosebtn.addEventListener('click', function () {
	modal.style.display = 'none';
});

const settingbtn = document.querySelector('.setting-button');
const settingwindow = document.querySelector('.setting-window');
settingbtn.addEventListener('click', function () {
	if (window.getComputedStyle(settingwindow).display === 'none') {
		settingwindow.style.display = 'block';
	} else {
		settingwindow.style.display = 'none';
	}
});
const settingClosebtn = document.querySelector('.settingClose');
settingClosebtn.addEventListener('click', function () {
	settingwindow.style.display = 'none';
});
function stockFilter(params) {
	const filteredData = alllistdata.filter((r) => {
		let allConditionsMet = false;
		for (let key in params) {
			for (let valuelist of params[key]) {
				// const { condition, value } = valuelist;
				const condition = valuelist['condition'];
				const value = valuelist['value'];
				if (condition === '=') {
					allConditionsMet = r[key] === value;
				} else if (condition === '<') {
					allConditionsMet = r[key] < value;
				} else if (condition === '>') {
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

document.addEventListener('DOMContentLoaded', function () {
	const alllistContainer = document.getElementById('alllist');
	fetch('/api/alllist')
		.then((response) => response.json())
		.then((data) => {
			console.log(data);
			alllistdata = data;
			alllistContainer.innerHTML = '';
			if (data.length === 0) {
				const emptyItem = document.createElement('li');
				emptyItem.className = 'watchlist-item';
				emptyItem.textContent = '暂无数据';
				alllistContainer.appendChild(emptyItem);
				return;
			}
			addtoli(data, alllistContainer);
		})
		.catch((error) => {
			console.error('读取 CSV 文件出错:', error);
			alllistContainer.innerHTML = '<li>加载数据出错</li>';
		});

	// 顶部图表
	const chartTop = LightweightCharts.createChart(document.getElementById('chartTop'), {
		width: 0,
		height: 0,
		rightPriceScale: { visible: true },
		leftPriceScale: { visible: false },
		timeScale: { visible: false }, // 隐藏顶部时间轴
		grid: { vertLines: { visible: false } },
	});
	const lineTop = chartTop.addSeries(LightweightCharts.LineSeries, {
		color: '#2196F3',
		lineWidth: 2,
	});
	lineTop.setData([
		{ time: '2023-01-01', value: 100 },
		{ time: '2023-01-02', value: 200 },
		{ time: '2023-01-03', value: 300 },
		{ time: '2023-01-04', value: 400 },
		{ time: '2023-01-05', value: 350 },
		{ time: '2023-01-06', value: 500 },
		{ time: '2023-01-07', value: 450 },
	]);

	// 底部图表
	const chartBottom = LightweightCharts.createChart(document.getElementById('chartBottom'), {
		width: 0,
		height: 0,
		rightPriceScale: { visible: true },
		leftPriceScale: { visible: false },
		timeScale: { visible: true },
		grid: { vertLines: { visible: false } },
	});
	const lineBottom = chartBottom.addSeries(LightweightCharts.LineSeries, {
		color: '#FF5722',
		lineWidth: 2,
	});
	lineBottom.setData([
		{ time: '2023-01-01', value: 90 },
		{ time: '2023-01-02', value: 180 },
		{ time: '2023-01-03', value: 270 },
		{ time: '2023-01-04', value: 360 },
		{ time: '2023-01-05', value: 320 },
		{ time: '2023-01-06', value: 480 },
		{ time: '2023-01-07', value: 400 },
	]);

	const topDom = document.getElementById('chartTop');
	const bottomDom = document.getElementById('chartBottom');
	const charts = [chartTop, chartBottom];
	const chartDoms = [topDom, bottomDom];

	// 统一自适应
	function syncResize() {
		chartDoms.forEach((dom, i) => {
			const chart = charts[i];
			chart.applyOptions({ width: dom.clientWidth, height: dom.clientHeight });
			chart.timeScale().fitContent();
		});
	}

	let syncing = false;
	function linkCharts(source, target) {
		// 1) 时间范围
		source.timeScale().subscribeVisibleTimeRangeChange((range) => {
			if (syncing || !range) return;
			syncing = true;
			target.timeScale().setVisibleRange(range);
			syncing = false;
		});
		// 2) 逻辑范围（缩放/滚动）
		source.timeScale().subscribeVisibleLogicalRangeChange((logicalRange) => {
			if (syncing || !logicalRange) return;
			syncing = true;
			target.timeScale().setVisibleLogicalRange(logicalRange);
			syncing = false;
		});
	}
	function linkAllCharts(charts) {
		for (let i = 0; i < charts.length; i++) {
			for (let j = 0; j < charts.length; j++) {
				if (i === j) continue; // 自己不跟自己联动
				linkCharts(charts[i], charts[j]);
			}
		}
	}
	linkAllCharts(charts);

	window.addEventListener('resize', syncResize);
});
