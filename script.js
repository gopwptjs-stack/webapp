// ========================================
// 1. HTML 요소 가져오기
// ========================================

const moneyForm = document.getElementById("moneyForm");
const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");

const addButton = document.getElementById("addButton");
const cancelButton = document.getElementById("cancelButton");

const recordList = document.getElementById("recordList");
const emptyMessage = document.getElementById("emptyMessage");

// 내역 건수
const recordCount = document.getElementById("recordCount");
const incomeCount = document.getElementById("incomeCount");
const expenseCount = document.getElementById("expenseCount");

// 년, 월, 일 조회
const yearFilter = document.getElementById("yearFilter");
const monthFilter = document.getElementById("monthFilter");
const dayFilter = document.getElementById("dayFilter");
const resetFilter = document.getElementById("resetFilter");

// 총수입, 총지출, 잔액
const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balance = document.getElementById("balance");

// 잔액 부족 경고
const balanceWarning = document.getElementById("balanceWarning");

// 도넛 차트
const mainChart = document.getElementById("mainChart");
const mainLegend = document.getElementById("mainLegend");

const incomeChart = document.getElementById("incomeChart");
const expenseChart = document.getElementById("expenseChart");

const incomeDetails = document.getElementById("incomeDetails");
const expenseDetails = document.getElementById("expenseDetails");
const expenseRate = document.getElementById("expenseRate");

// 내역 관리 버튼
const selectAll = document.getElementById("selectAll");
const deselectAll = document.getElementById("deselectAll");
const deleteSelected = document.getElementById("deleteSelected");


// ========================================
// 2. 카테고리 및 차트 색상 설정
// ========================================

const categories = {

    // 수입: 빨간색 계열
    income: [
        {
            name: "월급",
            icon: "💵",
            color: "#991b1b"
        },
        {
            name: "용돈",
            icon: "💰",
            color: "#ef4444"
        },
        {
            name: "기타",
            icon: "📦",
            color: "#fca5a5"
        }
    ],

    // 지출: 파란색 계열
    expense: [
        {
            name: "식비",
            icon: "🍚",
            color: "#10275c"
        },
        {
            name: "교통",
            icon: "🚌",
            color: "#1754b4"
        },
        {
            name: "쇼핑",
            icon: "🛍️",
            color: "#2196f3"
        },
        {
            name: "생활",
            icon: "🏠",
            color: "#75d5f5"
        },
        {
            name: "기타",
            icon: "📦",
            color: "#d5e8ff"
        }
    ]

};


// ========================================
// 3. 저장된 내역 불러오기
// ========================================

const STORAGE_KEY = "moneyLogRecords";

let records = [];

try {

    const savedRecords = JSON.parse(
        localStorage.getItem(STORAGE_KEY)
    );

    if (Array.isArray(savedRecords)) {

        records = savedRecords.filter(function(record) {

            return record &&
                typeof record.date === "string" &&
                typeof record.description === "string" &&
                typeof record.category === "string" &&
                ["income", "expense"].includes(record.type) &&
                Number.isSafeInteger(record.amount) &&
                record.amount > 0;

        });

    }

} catch (error) {

    console.error("내역 불러오기 실패", error);

}

// 현재 수정 중인 내역
let editingId = null;

// 선택된 내역 저장
const selectedIds = new Set();


// ========================================
// 4. 내역 자동 저장
// ========================================

function saveRecords() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(records)
        );

    } catch (error) {

        alert("자동 저장에 실패했습니다.");

        console.error(error);

    }

}


// ========================================
// 5. 오늘 날짜 가져오기
// ========================================

function getToday() {

    const now = new Date();

    const year = now.getFullYear();

    const month = String(
        now.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        now.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// ========================================
// 6. 날짜 표시 형식
// ========================================

function formatDate(date) {

    const [year, month, day] = date.split("-");

    return `${year}년 ${Number(month)}월 ${Number(day)}일`;

}


// ========================================
// 7. 금액 표시 형식
// ========================================

function formatMoney(amount) {

    return amount.toLocaleString("ko-KR") + "원";

}


// ========================================
// 8. 카테고리 자동 변경
// ========================================

function updateCategories() {

    const type = typeInput.value;

    categoryInput.innerHTML = "";

    categories[type].forEach(function(category) {

        const option = document.createElement("option");

        option.value = category.name;

        option.textContent =
            `${category.icon} ${category.name}`;

        categoryInput.appendChild(option);

    });

}

typeInput.addEventListener("change", updateCategories);


// ========================================
// 9. 년, 월, 일 선택 목록 생성
// ========================================

function setupDateFilters() {

    const now = new Date();

    const currentYear = now.getFullYear();

    yearFilter.innerHTML =
        '<option value="">전체 년도</option>';

    monthFilter.innerHTML =
        '<option value="">전체 월</option>';

    const years = new Set();

    // 선택 가능한 년도 만들기
    for (
        let year = currentYear + 1;
        year >= currentYear - 20;
        year--
    ) {

        years.add(year);

    }

    // 기존 저장 내역의 년도도 추가
    records.forEach(function(record) {

        const year = Number(
            record.date.split("-")[0]
        );

        if (Number.isInteger(year) && year > 0) {

            years.add(year);

        }

    });

    // 년도 최신순 정렬
    [...years].sort(function(a, b) {

        return b - a;

    }).forEach(function(year) {

        yearFilter.add(
            new Option(year + "년", year)
        );

    });

    // 1월부터 12월까지 추가
    for (let month = 1; month <= 12; month++) {

        monthFilter.add(
            new Option(month + "월", month)
        );

    }

    // 처음 실행 시 현재 년도와 월 선택
    yearFilter.value = currentYear;

    monthFilter.value = now.getMonth() + 1;

    updateDayOptions();

}


// ========================================
// 10. 월별 일수 자동 계산
// ========================================

function updateDayOptions() {

    const year = Number(yearFilter.value) || 2024;

    const month = Number(monthFilter.value);

    const previousDay = dayFilter.value;

    dayFilter.innerHTML =
        '<option value="">전체 일</option>';

    let lastDay = 31;

    // 선택한 월의 마지막 날짜 계산
    if (month) {

        const calendar = new Date();

        calendar.setFullYear(year, month, 0);

        lastDay = calendar.getDate();

    }

    // 1일부터 마지막 날짜까지 추가
    for (let day = 1; day <= lastDay; day++) {

        dayFilter.add(
            new Option(day + "일", day)
        );

    }

    // 기존 선택 날짜가 유효하면 유지
    dayFilter.value =
        Number(previousDay) <= lastDay
            ? previousDay
            : "";

}


// ========================================
// 11. 내역 추가 후 조회 날짜 설정
// ========================================

function setFilterDate(date) {

    const [year, month, day] = date.split("-");

    const yearExists = Array.from(
        yearFilter.options
    ).some(function(option) {

        return option.value === year;

    });

    // 선택 목록에 없는 년도 추가
    if (!yearExists) {

        yearFilter.add(
            new Option(year + "년", year)
        );

    }

    yearFilter.value = year;

    monthFilter.value = Number(month);

    updateDayOptions();

    dayFilter.value = Number(day);

}


// ========================================
// 12. 년, 월, 일별 내역 조회
// ========================================

function getFilteredRecords() {

    const selectedYear = yearFilter.value;
    const selectedMonth = monthFilter.value;
    const selectedDay = dayFilter.value;

    return records.filter(function(record) {

        const [year, month, day] =
            record.date.split("-");

        const yearMatch =
            !selectedYear ||
            Number(year) === Number(selectedYear);

        const monthMatch =
            !selectedMonth ||
            Number(month) === Number(selectedMonth);

        const dayMatch =
            !selectedDay ||
            Number(day) === Number(selectedDay);

        return yearMatch && monthMatch && dayMatch;

    });

}


// ========================================
// 13. 날짜 조회 이벤트
// ========================================

// 년도 변경
yearFilter.addEventListener("change", function() {

    updateDayOptions();

    selectedIds.clear();

    renderRecords();

});

// 월 변경
monthFilter.addEventListener("change", function() {

    updateDayOptions();

    selectedIds.clear();

    renderRecords();

});

// 일 변경
dayFilter.addEventListener("change", function() {

    selectedIds.clear();

    renderRecords();

});

// 전체 기간 조회
resetFilter.addEventListener("click", function() {

    yearFilter.value = "";

    monthFilter.value = "";

    updateDayOptions();

    dayFilter.value = "";

    selectedIds.clear();

    renderRecords();

});


// ========================================
// 14. 내역 추가 및 수정
// ========================================

moneyForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const date = dateInput.value;

    const type = typeInput.value;

    const category = categoryInput.value;

    const description = descriptionInput.value.trim();

    const amount = Number(amountInput.value);

    // 빈 입력값 검사
    if (!date || !description || !category) {

        alert("모든 내용을 입력해주세요.");

        return;

    }

    // 금액 검사
    if (
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        amount > 999999999999
    ) {

        alert("올바른 금액을 입력해주세요.");

        amountInput.value = "";

        amountInput.focus();

        return;

    }

    // 기존 내역 수정
    if (editingId !== null) {

        const record = records.find(function(item) {

            return item.id === editingId;

        });

        if (record) {

            record.date = date;

            record.type = type;

            record.category = category;

            record.description = description;

            record.amount = amount;

        }

    } else {

        // 새로운 내역 생성
        const newRecord = {

            id: Date.now().toString(36) +
                Math.random().toString(36).slice(2),

            date: date,

            type: type,

            category: category,

            description: description,

            amount: amount,

            createdAt: Date.now()

        };

        records.push(newRecord);

    }

    // 추가한 날짜로 조회 조건 변경
    setFilterDate(date);

    selectedIds.clear();

    saveRecords();

    resetForm();

    renderRecords();

});


// ========================================
// 15. 입력창 초기화
// ========================================

function resetForm() {

    editingId = null;

    descriptionInput.value = "";

    amountInput.value = "";

    addButton.textContent = "추가";

    cancelButton.hidden = true;

    descriptionInput.focus();

}

cancelButton.addEventListener("click", resetForm);


// ========================================
// 16. 테이블 셀 생성
// ========================================

function createCell(text, className = "") {

    const td = document.createElement("td");

    td.textContent = text;

    td.className = className;

    return td;

}


// ========================================
// 17. 내역 목록 화면 표시
// ========================================

function renderRecords() {

    recordList.innerHTML = "";

    const filteredRecords = getFilteredRecords();

    // 최신 날짜순 정렬
    filteredRecords.sort(function(a, b) {

        return b.date.localeCompare(a.date) ||
            (b.createdAt || 0) - (a.createdAt || 0);

    });

    // 전체 내역 건수
    recordCount.textContent = filteredRecords.length;

    // 수입 내역 건수
    incomeCount.textContent =
        filteredRecords.filter(function(record) {

            return record.type === "income";

        }).length;

    // 지출 내역 건수
    expenseCount.textContent =
        filteredRecords.filter(function(record) {

            return record.type === "expense";

        }).length;

    // 내역이 없는 경우
    emptyMessage.hidden =
        filteredRecords.length !== 0;

    emptyMessage.textContent = records.length === 0
        ? "아직 내역이 없어요."
        : "해당 기간의 내역이 없어요.";

    // 내역 목록 생성
    filteredRecords.forEach(function(record) {

        const tr = document.createElement("tr");

        // 체크박스 생성
        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";

        checkbox.checked = selectedIds.has(record.id);

        checkbox.setAttribute(
            "aria-label",
            record.description + " 선택"
        );

        checkbox.addEventListener("change", function() {

            if (checkbox.checked) {

                selectedIds.add(record.id);

            } else {

                selectedIds.delete(record.id);

            }

        });

        const checkboxCell = document.createElement("td");

        checkboxCell.appendChild(checkbox);

        tr.appendChild(checkboxCell);

        // 날짜 표시
        tr.appendChild(
            createCell(
                formatDate(record.date),
                "date-cell"
            )
        );

        // 수입 및 지출 표시
        tr.appendChild(
            createCell(
                record.type === "income"
                    ? "수입"
                    : "지출",

                record.type
            )
        );

        // 카테고리 표시
        const category = categories[record.type].find(
            function(item) {

                return item.name === record.category;

            }
        );

        const categoryName = category
            ? category.icon + " " + category.name
            : record.category;

        tr.appendChild(
            createCell(categoryName)
        );

        // 내용 표시
        tr.appendChild(
            createCell(record.description)
        );

        // 금액 앞에 + 또는 - 표시
        const sign = record.type === "income"
            ? "+"
            : "-";

        tr.appendChild(
            createCell(
                sign + formatMoney(record.amount),
                record.type + " amount-cell"
            )
        );

        // 수정 및 삭제 버튼 영역
        const actionCell = document.createElement("td");

        const actionButtons = document.createElement("div");

        actionButtons.className = "action-buttons";

        // 수정 버튼
        const editButton = document.createElement("button");

        editButton.textContent = "수정";

        editButton.className = "edit-button";

        editButton.addEventListener("click", function() {

            editRecord(record.id);

        });

        // 삭제 버튼
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "삭제";

        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function() {

            deleteRecord(record.id);

        });

        actionButtons.appendChild(editButton);

        actionButtons.appendChild(deleteButton);

        actionCell.appendChild(actionButtons);

        tr.appendChild(actionCell);

        recordList.appendChild(tr);

    });

    // 합계 및 차트 업데이트
    updateSummary(filteredRecords);

}


// ========================================
// 18. 총수입, 총지출, 잔액 계산
// ========================================

function updateSummary(filteredRecords) {

    let income = 0;

    let expense = 0;

    filteredRecords.forEach(function(record) {

        if (record.type === "income") {

            income += record.amount;

        } else {

            expense += record.amount;

        }

    });

    // 잔액 계산
    const remaining = income - expense;

    // 총수입 표시
    totalIncome.textContent = formatMoney(income);

    // 총지출 표시
    totalExpense.textContent = formatMoney(expense);

    // 잔액 표시
    balance.textContent = formatMoney(remaining);

    // 잔액 색상 변경
    balance.className =
        remaining >= 0 ? "positive" : "negative";

    // 잔액 부족 경고 메시지
    balanceWarning.hidden = remaining >= 0;

    // 전체 수입 및 지출 비교 차트
    updateMainChart(income, expense);

    // 수입 상세 차트
    updateDetailChart(
        filteredRecords,
        "income",
        income,
        incomeChart,
        incomeDetails
    );

    // 지출 상세 차트
    updateDetailChart(
        filteredRecords,
        "expense",
        expense,
        expenseChart,
        expenseDetails
    );

}


// ========================================
// 19. 전체 수입 및 지출 비교 차트
// ========================================

function updateMainChart(income, expense) {

    const data = [

        {
            name: "총수입",
            amount: income,
            color: "#ef4444"
        },

        {
            name: "총지출",
            amount: expense,
            color: "#2563eb"
        }

    ];

    createDonutChart(
        mainChart,
        mainLegend,
        data,
        "잔액",
        income - expense,
        income >= expense ? "positive" : "negative"
    );

    // 수입 대비 지출률
    if (income > 0) {

        const rate = expense / income * 100;

        expenseRate.textContent =
            `수입 대비 지출률: ${rate.toFixed(1)}%`;

    } else if (expense > 0) {

        expenseRate.textContent =
            "수입 대비 지출률: 계산 불가 (수입 없음)";

    } else {

        expenseRate.textContent =
            "수입 대비 지출률: 0%";

    }

}


// ========================================
// 20. 카테고리별 상세 차트
// ========================================

function updateDetailChart(
    filteredRecords,
    type,
    total,
    chartContainer,
    legendContainer
) {

    const categoryNames = categories[type].map(
        function(category) {

            return category.name;

        }
    );

    const data = categories[type].map(function(category) {

        let categoryTotal = 0;

        // 카테고리별 금액 계산
        filteredRecords.forEach(function(record) {

            const recordCategory = categoryNames.includes(
                record.category
            ) ? record.category : "기타";

            if (
                record.type === type &&
                recordCategory === category.name
            ) {

                categoryTotal += record.amount;

            }

        });

        return {

            name: category.icon + " " + category.name,

            amount: categoryTotal,

            color: category.color

        };

    });

    createDonutChart(
        chartContainer,
        legendContainer,
        data,
        type === "income" ? "총수입" : "총지출",
        total,
        type
    );

}


// ========================================
// 21. 공통 도넛 차트 생성
// ========================================

function createDonutChart(
    chartContainer,
    legendContainer,
    data,
    centerTitle,
    centerAmount,
    centerClass
) {

    chartContainer.innerHTML = "";

    legendContainer.innerHTML = "";

    // 전체 금액 계산
    const total = data.reduce(function(sum, item) {

        return sum + item.amount;

    }, 0);

    // 금액이 있는 카테고리만 가져오기
    const activeData = data.filter(function(item) {

        return item.amount > 0;

    });

    let currentPercent = 0;

    const segments = [];

    // 도넛 차트 생성
    const donut = document.createElement("div");

    donut.className = "donut-chart";

    // 내역이 없는 경우
    if (total === 0) {

        donut.style.background = "#e5e7eb";

    } else if (activeData.length === 1) {

        // 카테고리가 한 개인 경우
        donut.style.background = activeData[0].color;

    } else {

        // 카테고리가 여러 개인 경우
        activeData.forEach(function(item, index) {

            const percent = item.amount / total * 100;

            const start = currentPercent;

            const end = index === activeData.length - 1
                ? 100
                : Math.min(start + percent, 100);

            // 흰색 구분선 크기 설정
            const gap = Math.min(
                0.35,
                (end - start) * 0.08
            );

            const colorEnd = end - gap;

            // 카테고리 색상 추가
            segments.push(
                `${item.color} ${start}% ${colorEnd}%`
            );

            // 흰색 구분선 추가
            segments.push(
                `#ffffff ${colorEnd}% ${end}%`
            );

            currentPercent = end;

        });

        donut.style.background =
            `conic-gradient(${segments.join(", ")})`;

    }

    // 도넛 차트 중앙 영역
    const center = document.createElement("div");

    center.className = "donut-center";

    const title = document.createElement("span");

    title.textContent = centerTitle;

    const amount = document.createElement("strong");

    amount.textContent = formatMoney(centerAmount);

    amount.className = centerClass;

    center.appendChild(title);

    center.appendChild(amount);

    donut.appendChild(center);

    chartContainer.appendChild(donut);

    // 카테고리별 금액 및 비율
    data.forEach(function(item) {

        const percent = total > 0
            ? item.amount / total * 100
            : 0;

        createChartLegend(
            legendContainer,
            item.name,
            item.amount,
            item.color,
            percent
        );

    });

}


// ========================================
// 22. 차트 상세 목록 생성
// ========================================

function createChartLegend(
    container,
    name,
    amount,
    color,
    percent
) {

    const row = document.createElement("div");

    row.className = "chart-legend";

    // 색상 표시
    const colorBox = document.createElement("span");

    colorBox.className = "legend-color";

    colorBox.style.backgroundColor = color;

    // 카테고리 이름
    const label = document.createElement("span");

    label.textContent = name;

    // 금액 및 비율 표시
    const value = document.createElement("span");

    value.className = "legend-value";

    value.textContent =
        `${formatMoney(amount)} (${percent.toFixed(1)}%)`;

    row.appendChild(colorBox);

    row.appendChild(label);

    row.appendChild(value);

    container.appendChild(row);

}


// ========================================
// 23. 내역 수정
// ========================================

function editRecord(id) {

    const record = records.find(function(item) {

        return item.id === id;

    });

    if (!record) {

        return;

    }

    editingId = id;

    dateInput.value = record.date;

    typeInput.value = record.type;

    updateCategories();

    categoryInput.value = record.category;

    if (!categoryInput.value) {

        categoryInput.value = "기타";

    }

    descriptionInput.value = record.description;

    amountInput.value = record.amount;

    addButton.textContent = "수정 완료";

    cancelButton.hidden = false;

    moneyForm.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

    descriptionInput.focus();

}


// ========================================
// 24. 개별 내역 삭제
// ========================================

function deleteRecord(id) {

    if (!confirm("해당 내역을 삭제하시겠습니까?")) {

        return;

    }

    records = records.filter(function(record) {

        return record.id !== id;

    });

    selectedIds.delete(id);

    if (editingId === id) {

        resetForm();

    }

    saveRecords();

    renderRecords();

}


// ========================================
// 25. 전체 선택
// ========================================

selectAll.addEventListener("click", function() {

    getFilteredRecords().forEach(function(record) {

        selectedIds.add(record.id);

    });

    renderRecords();

});


// ========================================
// 26. 전체 선택 해제
// ========================================

deselectAll.addEventListener("click", function() {

    selectedIds.clear();

    renderRecords();

});


// ========================================
// 27. 선택한 내역 삭제
// ========================================

deleteSelected.addEventListener("click", function() {

    // 선택된 내역이 없는 경우
    if (selectedIds.size === 0) {

        alert("삭제할 내역을 선택해주세요.");

        return;

    }

    // 삭제 확인
    if (!confirm("선택한 내역을 삭제하시겠습니까?")) {

        return;

    }

    // 선택한 내역 삭제
    records = records.filter(function(record) {

        return !selectedIds.has(record.id);

    });

    if (selectedIds.has(editingId)) {

        resetForm();

    }

    selectedIds.clear();

    saveRecords();

    renderRecords();

});


// ========================================
// 28. 프로그램 처음 실행
// ========================================

// 오늘 날짜 설정
dateInput.value = getToday();

// 년, 월, 일 조회 목록 생성
setupDateFilters();

// 카테고리 설정
updateCategories();

// 내역 및 통계 화면 표시
renderRecords();