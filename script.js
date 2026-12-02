// ========================================
// 1. Supabase 연결 설정
// ========================================

const SUPABASE_UR = "https://hturngvlydymdwcowidd.supabase.co";
const SUPABASE_KEY = "sb_publishable_5uYVQjRN2zYahoSOvgRsPg_jRJs2khm";

let db = null;

try {

    db = window.supabase.createClient(
        SUPABASE_UR,
        SUPABASE_KEY,
        {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        }
    );

} catch (error) {

    console.error("Supabase 연결 설정 오류", error);

}


// ========================================
// 2. 로그인 관련 HTML 요소
// ========================================

const authScreen = document.getElementById("authScreen");
const appScreen = document.getElementById("appScreen");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authButton = document.getElementById("authButton");
const switchAuth = document.getElementById("switchAuth");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authMessage = document.getElementById("authMessage");

const userEmail = document.getElementById("userEmail");
const logoutButton = document.getElementById("logoutButton");

let isSignUp = false;
let currentUser = null;


// ========================================
// 3. 인증 메시지 표시
// ========================================

function showAuthMessage(message, isError = false) {

    authMessage.textContent = message;

    authMessage.className = isError
        ? "auth-error"
        : "auth-success";

}


// ========================================
// 4. 로그인 및 회원가입 화면 전환
// ========================================

switchAuth.addEventListener("click", function() {

    isSignUp = !isSignUp;

    if (isSignUp) {

        authTitle.textContent = "회원가입";
        authButton.textContent = "회원가입";
        switchAuth.textContent = "로그인 화면으로 돌아가기";
        passwordInput.autocomplete = "new-password";

    } else {

        authTitle.textContent = "로그인";
        authButton.textContent = "로그인";
        switchAuth.textContent = "회원가입";
        passwordInput.autocomplete = "current-password";

    }

    passwordInput.value = "";

    showAuthMessage("");

});


// ========================================
// 5. 로그인 상태에 따른 화면 변경
// ========================================

function updateAuthScreen(session) {

    const previousUserId = currentUser?.id;

    currentUser = session ? session.user : null;

    if (currentUser) {

        authScreen.hidden = true;
        appScreen.hidden = false;

        userEmail.textContent = currentUser.email || "";

        passwordInput.value = "";

        showAuthMessage("");

        if (previousUserId !== currentUser.id) {

            authVersion++;

            loadingRecords = true;
            loadFailed = false;

            records = [];

            selectedIds.clear();

            resetForm(false);

            setupDateFilters();

            renderRecords();

            const userId = currentUser.id;
            const version = ++loadVersion;

            setTimeout(function() {

                if (
                    currentUser?.id === userId &&
                    loadVersion === version
                ) {

                    loadRecords();

                }

            }, 0);

        }

    } else {

        authScreen.hidden = false;
        appScreen.hidden = true;

        userEmail.textContent = "";
        passwordInput.value = "";

        loadVersion++;
        authVersion++;

        loadingRecords = false;
        loadFailed = false;

        records = [];

        selectedIds.clear();

        resetForm(false);

        setupDateFilters();

        renderRecords();

    }

    // 로그인 후 예전 내역 버튼 표시
    updateMigrationButton();

}


// ========================================
// 6. 인증 오류 메시지 한국어 변환
// ========================================

function getAuthErrorMessage(error) {

    const message = error.message || "";

    if (
        error.code === "invalid_credentials" ||
        message.includes("Invalid login credentials")
    ) {

        return "이메일 또는 비밀번호가 올바르지 않습니다.";

    }

    if (
        error.code === "email_not_confirmed" ||
        message.includes("Email not confirmed")
    ) {

        return "이메일 인증을 먼저 완료해주세요.";

    }

    if (
        error.code === "user_already_exists" ||
        message.includes("User already registered")
    ) {

        return "이미 가입된 이메일입니다.";

    }

    if (
        error.code === "weak_password" ||
        message.includes("Password should be")
    ) {

        return "비밀번호 보안 조건을 확인해주세요.";

    }

    if (error.status === 429) {

        return "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.";

    }

    if (
        message.includes("Failed to fetch") ||
        message.includes("fetch")
    ) {

        return "인터넷 연결과 Supabase 설정을 확인해주세요.";

    }

    return message || "인증 처리 중 오류가 발생했습니다.";

}


// ========================================
// 7. 이메일 회원가입 및 로그인
// ========================================

authForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (!db) {

        showAuthMessage(
            "Supabase 연결 정보를 확인해주세요.",
            true
        );

        return;

    }

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const signingUp = isSignUp;

    if (!email || !password) {

        showAuthMessage(
            "이메일과 비밀번호를 입력해주세요.",
            true
        );

        return;

    }

    if (signingUp && password.length < 6) {

        showAuthMessage(
            "비밀번호는 6자리 이상 입력해주세요.",
            true
        );

        return;

    }

    authButton.disabled = true;
    switchAuth.disabled = true;
    authButton.textContent = "처리 중...";

    showAuthMessage("");

    try {

        if (signingUp) {

            const { data, error } = await db.auth.signUp({

                email: email,
                password: password

            });

            if (error) {

                throw error;

            }

            if (data.session) {

                updateAuthScreen(data.session);

            } else {

                isSignUp = false;

                authTitle.textContent = "로그인";
                switchAuth.textContent = "회원가입";

                passwordInput.autocomplete = "current-password";
                passwordInput.value = "";

                showAuthMessage(
                    "가입 요청이 완료되었습니다. " +
                    "이메일 인증 메일을 확인해주세요."
                );

            }

        } else {

            const { data, error } =
                await db.auth.signInWithPassword({

                    email: email,
                    password: password

                });

            if (error) {

                throw error;

            }

            updateAuthScreen(data.session);

        }

    } catch (error) {

        showAuthMessage(
            getAuthErrorMessage(error),
            true
        );

        alert(getAuthErrorMessage(error));

        console.error("인증 오류", error);

    } finally {

        authButton.disabled = false;
        switchAuth.disabled = false;

        authButton.textContent =
            isSignUp ? "회원가입" : "로그인";

    }

});


// ========================================
// 8. 로그아웃
// ========================================

logoutButton.addEventListener("click", async function() {

    if (!db) {

        return;

    }

    if (migratingRecords) {

        alert("예전 내역을 옮기는 중입니다.");

        return;

    }

    logoutButton.disabled = true;
    logoutButton.textContent = "로그아웃 중...";

    try {

        const { error } = await db.auth.signOut({

            scope: "local"

        });

        if (error) {

            throw error;

        }

        isSignUp = false;

        authTitle.textContent = "로그인";
        authButton.textContent = "로그인";
        switchAuth.textContent = "회원가입";

        passwordInput.autocomplete = "current-password";

        authForm.reset();

        updateAuthScreen(null);

        showAuthMessage("로그아웃되었습니다.");

    } catch (error) {

        alert("로그아웃 실패: " + error.message);

    } finally {

        logoutButton.disabled = false;
        logoutButton.textContent = "로그아웃";

    }

});


// ========================================
// 9. 로그인 상태 유지
// ========================================

async function initializeAuth() {

    if (!db) {

        updateAuthScreen(null);

        showAuthMessage(
            "Supabase URL과 Publishable Key를 확인해주세요.",
            true
        );

        return;

    }

    db.auth.onAuthStateChange(function(event, session) {

        updateAuthScreen(session);

    });

    try {

        const { data, error } = await db.auth.getSession();

        if (error) {

            throw error;

        }

        updateAuthScreen(data.session);

    } catch (error) {

        updateAuthScreen(null);

        showAuthMessage(
            getAuthErrorMessage(error),
            true
        );

    }

}


// ========================================
// 10. 가계부 HTML 요소 가져오기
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

const recordCount = document.getElementById("recordCount");
const incomeCount = document.getElementById("incomeCount");
const expenseCount = document.getElementById("expenseCount");

const yearFilter = document.getElementById("yearFilter");
const monthFilter = document.getElementById("monthFilter");
const dayFilter = document.getElementById("dayFilter");
const resetFilter = document.getElementById("resetFilter");

const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balance = document.getElementById("balance");

const balanceWarning = document.getElementById("balanceWarning");

const mainChart = document.getElementById("mainChart");
const mainLegend = document.getElementById("mainLegend");

const incomeChart = document.getElementById("incomeChart");
const expenseChart = document.getElementById("expenseChart");

const incomeDetails = document.getElementById("incomeDetails");
const expenseDetails = document.getElementById("expenseDetails");
const expenseRate = document.getElementById("expenseRate");

const selectAll = document.getElementById("selectAll");
const deselectAll = document.getElementById("deselectAll");
const deleteSelected = document.getElementById("deleteSelected");
const deleteAll = document.getElementById("deleteAll");


// ========================================
// 11. 카테고리 및 차트 색상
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
// 12. 상태 관리 변수
// ========================================

// Supabase에서 가져온 내역
let records = [];

// 현재 수정 중인 내역
let editingId = null;

// 선택된 내역
const selectedIds = new Set();

// 로그인 및 조회 상태
let loadVersion = 0;
let authVersion = 0;

// 저장 상태
let addingRecord = false;

// 조회 상태
let loadingRecords = false;

// 조회 실패 상태
let loadFailed = false;

// 삭제 상태
let deletingRecords = false;

// 예전 내역 이전 상태
let migratingRecords = false;


// ========================================
// 13. Supabase 내역 불러오기
// ========================================

async function loadRecords() {

    if (!db || !currentUser) {

        return;

    }

    const userId = currentUser.id;
    const version = ++loadVersion;

    loadingRecords = true;
    loadFailed = false;

    renderRecords();

    try {

        const allRows = [];
        const pageSize = 500;

        let offset = 0;

        while (true) {

            const { data, error } = await db

                .from("transactions")

                .select(
                    "id,user_id,date,type,category,description,amount,created_at"
                )

                .eq("user_id", userId)

                .order("date", { ascending: false })

                .order("created_at", { ascending: false })

                .order("id", { ascending: false })

                .range(offset, offset + pageSize - 1);

            if (
                version !== loadVersion ||
                currentUser?.id !== userId
            ) {

                return;

            }

            if (error) {

                throw error;

            }

            const rows = data || [];

            allRows.push(...rows);

            if (rows.length === 0) {

                break;

            }

            offset += rows.length;

        }

        // Supabase 데이터를 화면에서 사용하는 형식으로 변환
        records = allRows.map(function(row) {

            return {

                id: row.id,

                date: row.date,

                type: row.type,

                category: row.category,

                description: row.description,

                amount: Number(row.amount),

                createdAt: Date.parse(row.created_at) || 0

            };

        });

        // 기존 날짜 조회 조건 저장
        const year = yearFilter.value;
        const month = monthFilter.value;
        const day = dayFilter.value;

        setupDateFilters();

        yearFilter.value = year;
        monthFilter.value = month;

        updateDayOptions();

        dayFilter.value = day;

        selectedIds.clear();

    } catch (error) {

        if (
            version !== loadVersion ||
            currentUser?.id !== userId
        ) {

            return;

        }

        loadFailed = true;

        alert("내역 조회 실패: " + error.message);

        console.error(error);

    } finally {

        if (
            version === loadVersion &&
            currentUser?.id === userId
        ) {

            loadingRecords = false;

            renderRecords();

        }

    }

}


// ========================================
// 14. 기존 수정용 함수
// ========================================

function saveRecords() {

    // 기존 수정 기능은 화면에서만 유지
    // Supabase UPDATE는 아직 연결하지 않음

}


// ========================================
// 15. 오늘 날짜 가져오기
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
// 16. 날짜 표시 형식
// ========================================

function formatDate(date) {

    const [year, month, day] = date.split("-");

    return `${year}년 ${Number(month)}월 ${Number(day)}일`;

}


// ========================================
// 17. 금액 표시 형식
// ========================================

function formatMoney(amount) {

    return amount.toLocaleString("ko-KR") + "원";

}


// ========================================
// 18. 카테고리 자동 변경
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
// 19. 년, 월, 일 선택 목록 생성
// ========================================

function setupDateFilters() {

    const now = new Date();

    const currentYear = now.getFullYear();

    yearFilter.innerHTML =
        '<option value="">전체 년도</option>';

    monthFilter.innerHTML =
        '<option value="">전체 월</option>';

    const years = new Set();

    for (
        let year = currentYear + 1;
        year >= currentYear - 20;
        year--
    ) {

        years.add(year);

    }

    records.forEach(function(record) {

        const year = Number(record.date.split("-")[0]);

        if (Number.isInteger(year) && year > 0) {

            years.add(year);

        }

    });

    [...years].sort(function(a, b) {

        return b - a;

    }).forEach(function(year) {

        yearFilter.add(
            new Option(year + "년", year)
        );

    });

    for (let month = 1; month <= 12; month++) {

        monthFilter.add(
            new Option(month + "월", month)
        );

    }

    yearFilter.value = currentYear;

    monthFilter.value = now.getMonth() + 1;

    updateDayOptions();

}


// ========================================
// 20. 월별 일수 자동 계산
// ========================================

function updateDayOptions() {

    const year = Number(yearFilter.value) || 2024;

    const month = Number(monthFilter.value);

    const previousDay = dayFilter.value;

    dayFilter.innerHTML =
        '<option value="">전체 일</option>';

    let lastDay = 31;

    if (month) {

        const calendar = new Date();

        calendar.setFullYear(year, month, 0);

        lastDay = calendar.getDate();

    }

    for (let day = 1; day <= lastDay; day++) {

        dayFilter.add(
            new Option(day + "일", day)
        );

    }

    dayFilter.value =
        Number(previousDay) <= lastDay
            ? previousDay
            : "";

}


// ========================================
// 21. 내역 추가 후 날짜 조회 설정
// ========================================

function setFilterDate(date) {

    const [year, month, day] = date.split("-");

    const yearExists = Array.from(
        yearFilter.options
    ).some(function(option) {

        return option.value === year;

    });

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
// 22. 년, 월, 일별 내역 조회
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
// 23. 날짜 조회 이벤트
// ========================================

yearFilter.addEventListener("change", function() {

    updateDayOptions();

    selectedIds.clear();

    renderRecords();

});


monthFilter.addEventListener("change", function() {

    updateDayOptions();

    selectedIds.clear();

    renderRecords();

});


dayFilter.addEventListener("change", function() {

    selectedIds.clear();

    renderRecords();

});


resetFilter.addEventListener("click", function() {

    yearFilter.value = "";

    monthFilter.value = "";

    updateDayOptions();

    dayFilter.value = "";

    selectedIds.clear();

    renderRecords();

});


// ========================================
// 24. 내역 추가 및 수정
// ========================================

moneyForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // 중복 저장 방지
    if (addingRecord || migratingRecords) {

        return;

    }

    if (!currentUser) {

        alert("로그인이 필요합니다.");

        return;

    }

    const date = dateInput.value;

    const type = typeInput.value;

    const category = categoryInput.value;

    const memo = descriptionInput.value.trim();

    const description = memo;

    const amount = Number(amountInput.value);

    // 빈칸 검사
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

        setFilterDate(date);

        selectedIds.clear();

        saveRecords();

        resetForm();

        renderRecords();

        return;

    }

    // Supabase 정수 컬럼 최대 금액 검사
    if (amount > 2147483647) {

        alert("금액은 2,147,483,647원 이하여야 합니다.");

        amountInput.focus();

        return;

    }

    const userId = currentUser.id;

    const sessionVersion = authVersion;

    // 저장 중 버튼 잠금
    addingRecord = true;

    addButton.disabled = true;

    addButton.textContent = "저장 중...";

    updateMigrationButton();

    try {

        const { error } = await db

            .from("transactions")

            .insert({

                user_id: userId,

                date: date,

                type: type,

                category: category,

                description: memo,

                amount: amount

            });

        if (error) {

            throw error;

        }

        if (
            currentUser?.id !== userId ||
            sessionVersion !== authVersion
        ) {

            return;

        }

        setFilterDate(date);

        selectedIds.clear();

        resetForm();

        await loadRecords();

    } catch (error) {

        alert("내역 추가 실패: " + error.message);

        console.error(error);

    } finally {

        // 성공 또는 실패 후 버튼 복구
        addingRecord = false;

        addButton.disabled = false;

        addButton.textContent =
            editingId === null ? "추가" : "수정 완료";

        updateMigrationButton();

    }

});


// ========================================
// 25. 입력창 초기화
// ========================================

function resetForm(shouldFocus = true) {

    editingId = null;

    descriptionInput.value = "";

    amountInput.value = "";

    addButton.textContent =
        addingRecord ? "저장 중..." : "추가";

    cancelButton.hidden = true;

    if (shouldFocus) {

        descriptionInput.focus();

    }

}


cancelButton.addEventListener("click", function() {

    resetForm();

});


// ========================================
// 26. 테이블 셀 생성
// ========================================

function createCell(text, className = "") {

    const td = document.createElement("td");

    td.textContent = text;

    td.className = className;

    return td;

}


// ========================================
// 27. 내역 목록 화면 표시
// ========================================

function renderRecords() {

    recordList.innerHTML = "";

    const filteredRecords = getFilteredRecords();

    // 최신순 정렬
    filteredRecords.sort(function(a, b) {

        return b.date.localeCompare(a.date) ||
            (b.createdAt || 0) - (a.createdAt || 0);

    });

    recordCount.textContent = filteredRecords.length;

    incomeCount.textContent =
        filteredRecords.filter(function(record) {

            return record.type === "income";

        }).length;

    expenseCount.textContent =
        filteredRecords.filter(function(record) {

            return record.type === "expense";

        }).length;

    // 로딩 메시지 및 빈 목록 메시지
    emptyMessage.hidden =
        !loadingRecords &&
        !loadFailed &&
        filteredRecords.length !== 0;

    emptyMessage.textContent = loadingRecords

        ? "⏳ 불러오는 중..."

        : loadFailed

            ? "내역을 불러오지 못했어요."

            : records.length === 0

                ? "아직 내역이 없어요."

                : "해당 기간의 내역이 없어요.";

    filteredRecords.forEach(function(record) {

        const tr = document.createElement("tr");

        // 체크박스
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

        // 날짜
        tr.appendChild(

            createCell(
                formatDate(record.date),
                "date-cell"
            )

        );

        // 수입 및 지출 구분
        tr.appendChild(

            createCell(

                record.type === "income"
                    ? "수입"
                    : "지출",

                record.type

            )

        );

        // 카테고리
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

        // 내용
        tr.appendChild(
            createCell(record.description)
        );

        // 금액
        const sign = record.type === "income"
            ? "+"
            : "-";

        tr.appendChild(

            createCell(
                sign + formatMoney(record.amount),
                record.type + " amount-cell"
            )

        );

        // 수정 및 삭제 버튼
        const actionCell = document.createElement("td");

        const actionButtons = document.createElement("div");

        actionButtons.className = "action-buttons";

        // 수정 버튼
        const editButton = document.createElement("button");

        editButton.type = "button";

        editButton.textContent = "수정";

        editButton.className = "edit-button";

        editButton.addEventListener("click", function() {

            editRecord(record.id);

        });

        // 삭제 버튼
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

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

    // 통계 및 차트 업데이트
    updateSummary(filteredRecords);

}


// ========================================
// 28. 총수입, 총지출, 잔액 계산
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

    const remaining = income - expense;

    totalIncome.textContent = formatMoney(income);

    totalExpense.textContent = formatMoney(expense);

    balance.textContent = formatMoney(remaining);

    balance.className =
        remaining >= 0 ? "positive" : "negative";

    balanceWarning.hidden = remaining >= 0;

    updateMainChart(income, expense);

    updateDetailChart(
        filteredRecords,
        "income",
        income,
        incomeChart,
        incomeDetails
    );

    updateDetailChart(
        filteredRecords,
        "expense",
        expense,
        expenseChart,
        expenseDetails
    );

}


// ========================================
// 29. 수입 및 지출 비교 차트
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
// 30. 카테고리별 상세 차트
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
// 31. 공통 도넛 차트 생성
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

    const total = data.reduce(function(sum, item) {

        return sum + item.amount;

    }, 0);

    const activeData = data.filter(function(item) {

        return item.amount > 0;

    });

    let currentPercent = 0;

    const segments = [];

    const donut = document.createElement("div");

    donut.className = "donut-chart";

    if (total === 0) {

        donut.style.background = "#e5e7eb";

    } else if (activeData.length === 1) {

        donut.style.background = activeData[0].color;

    } else {

        activeData.forEach(function(item, index) {

            const percent = item.amount / total * 100;

            const start = currentPercent;

            const end = index === activeData.length - 1

                ? 100

                : Math.min(start + percent, 100);

            const gap = Math.min(

                0.35,

                (end - start) * 0.08

            );

            const colorEnd = end - gap;

            segments.push(

                `${item.color} ${start}% ${colorEnd}%`

            );

            segments.push(

                `#ffffff ${colorEnd}% ${end}%`

            );

            currentPercent = end;

        });

        donut.style.background =
            `conic-gradient(${segments.join(", ")})`;

    }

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
// 32. 차트 상세 목록 생성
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

    const colorBox = document.createElement("span");

    colorBox.className = "legend-color";

    colorBox.style.backgroundColor = color;

    const label = document.createElement("span");

    label.textContent = name;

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
// 33. 내역 수정
// ========================================

function editRecord(id) {

    if (
        addingRecord ||
        migratingRecords ||
        !currentUser
    ) {

        return;

    }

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
// 34. Supabase 내역 삭제
// ========================================

async function deleteFromSupabase(ids = null) {

    if (
        !db ||
        !currentUser ||
        deletingRecords ||
        migratingRecords
    ) {

        return;

    }

    const userId = currentUser.id;

    const sessionVersion = authVersion;

    deletingRecords = true;

    updateMigrationButton();

    try {

        let query = db

            .from("transactions")

            .delete()

            .eq("user_id", userId);

        if (ids !== null) {

            if (ids.length === 0) {

                return;

            }

            query = ids.length === 1

                ? query.eq("id", ids[0])

                : query.in("id", ids);

        }

        const { error } = await query;

        if (error) {

            throw error;

        }

        if (
            currentUser?.id !== userId ||
            sessionVersion !== authVersion
        ) {

            return;

        }

        if (ids === null || ids.includes(editingId)) {

            resetForm(false);

        }

        selectedIds.clear();

        await loadRecords();

    } catch (error) {

        if (
            currentUser?.id === userId &&
            sessionVersion === authVersion
        ) {

            alert("내역 삭제 실패: " + error.message);

        }

        console.error(error);

    } finally {

        deletingRecords = false;

        updateMigrationButton();

    }

}


// ========================================
// 35. 개별 삭제
// ========================================

async function deleteRecord(id) {

    if (
        !currentUser ||
        deletingRecords ||
        migratingRecords
    ) {

        return;

    }

    if (!confirm("해당 내역을 삭제하시겠습니까?")) {

        return;

    }

    await deleteFromSupabase([id]);

}


// ========================================
// 36. 전체 선택
// ========================================

selectAll.addEventListener("click", function() {

    getFilteredRecords().forEach(function(record) {

        selectedIds.add(record.id);

    });

    renderRecords();

});


// ========================================
// 37. 전체 선택 해제
// ========================================

deselectAll.addEventListener("click", function() {

    selectedIds.clear();

    renderRecords();

});


// ========================================
// 38. 선택 삭제
// ========================================

deleteSelected.addEventListener("click", async function() {

    if (
        !currentUser ||
        deletingRecords ||
        migratingRecords
    ) {

        return;

    }

    if (selectedIds.size === 0) {

        alert("삭제할 내역을 선택해주세요.");

        return;

    }

    if (!confirm("선택한 내역을 삭제하시겠습니까?")) {

        return;

    }

    await deleteFromSupabase([...selectedIds]);

});


// ========================================
// 39. 전체 지우기
// ========================================

deleteAll.addEventListener("click", async function() {

    if (
        !currentUser ||
        deletingRecords ||
        migratingRecords
    ) {

        return;

    }

    if (!confirm(
        "현재 로그인한 사용자의 모든 기간 내역을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다."
    )) {

        return;

    }

    await deleteFromSupabase();

});


// ========================================
// 40. 예전 내역 옮기기 버튼 생성
// ========================================

// HTML을 수정하지 않고 JavaScript에서 버튼 생성
const migrationButton = document.createElement("button");

// 버튼 ID 설정
migrationButton.id = "migrationButton";

// 버튼 종류 설정
migrationButton.type = "button";

// 버튼 이름 설정
migrationButton.textContent = "📦 예전 내역 옮기기";

// 기존 CSS 적용
migrationButton.className = "secondary";

// 로그인 전에는 숨기기
migrationButton.hidden = true;

// 전체 지우기 버튼 오른쪽에 배치
deleteAll.insertAdjacentElement(
    "afterend",
    migrationButton
);


// ========================================
// 41. LocalStorage 예전 내역 가져오기
// ========================================

function getOldRecords() {

    const savedData = localStorage.getItem("records");

    // 저장된 내역이 없으면 빈 배열 반환
    if (savedData === null) {

        return [];

    }

    // 문자열을 배열로 변환
    const oldRecords = JSON.parse(savedData);

    // 올바른 배열인지 검사
    if (!Array.isArray(oldRecords)) {

        throw new Error(
            "예전 내역의 데이터 형식이 올바르지 않습니다."
        );

    }

    return oldRecords;

}


// ========================================
// 42. 예전 내역 버튼 표시 (수정)
// ========================================

function updateMigrationButton() {

    // 로그인하지 않은 경우에만 숨기기
    if (!currentUser || !db) {

        migrationButton.hidden = true;

        return;

    }

    // 로그인 후에는 예전 내역이 없어도 항상 표시
    migrationButton.hidden = false;

    // 다른 작업 중에는 버튼 잠금
    migrationButton.disabled =

        migratingRecords ||

        addingRecord ||

        deletingRecords;

    // 이전 상태에 따라 버튼 글자 변경
    migrationButton.textContent =

        migratingRecords

            ? "⏳ 옮기는 중..."

            : "📦 예전 내역 옮기기";

}


// ========================================
// 43. 예전 내역 데이터 변환 및 검사
// ========================================

function convertOldRecords(oldRecords, userId) {

    return oldRecords.map(function(record, index) {

        const number = index + 1;

        // 데이터 형식 검사
        if (!record || typeof record !== "object") {

            throw new Error(
                `${number}번째 내역의 형식이 올바르지 않습니다.`
            );

        }

        // 날짜 가져오기
        const date = String(
            record.date ?? ""
        ).trim();

        // 수입 또는 지출
        const type = record.type;

        // 카테고리 가져오기
        const category = String(
            record.category ?? ""
        ).trim();

        // 예전 memo를 description으로 변환
        const description = String(

            record.memo ??

            record.description ??

            ""

        ).trim();

        // 금액 가져오기
        const amount = Number(record.amount);

        // 날짜 형식 검사
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {

            throw new Error(
                `${number}번째 내역의 날짜가 올바르지 않습니다.`
            );

        }

        const parsedDate = new Date(
            date + "T00:00:00Z"
        );

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {

            throw new Error(
                `${number}번째 내역의 날짜가 올바르지 않습니다.`
            );

        }

        // 수입 및 지출 검사
        if (
            type !== "income" &&
            type !== "expense"
        ) {

            throw new Error(
                `${number}번째 내역의 수입·지출 구분이 올바르지 않습니다.`
            );

        }

        // 빈칸 검사
        if (!category || !description) {

            throw new Error(
                `${number}번째 내역의 카테고리 또는 내용이 비어 있습니다.`
            );

        }

        // 금액 검사
        if (
            !Number.isSafeInteger(amount) ||
            amount <= 0 ||
            amount > 2147483647
        ) {

            throw new Error(
                `${number}번째 내역의 금액이 올바르지 않습니다.`
            );

        }

        // Supabase 테이블에 맞게 변환
        return {

            user_id: userId,

            date: date,

            type: type,

            category: category,

            description: description,

            amount: amount

        };

    });

}


// ========================================
// 44. 예전 내역 Supabase로 옮기기 (수정)
// ========================================

async function migrateOldRecords() {

    // 로그인 및 작업 상태 확인
    if (
        !db ||
        !currentUser ||
        migratingRecords ||
        addingRecord ||
        deletingRecords
    ) {

        return;

    }

    let oldRecords;

    let originalData;

    try {

        // 기존 LocalStorage 데이터 확인
        originalData = localStorage.getItem("records");

        // 저장된 데이터가 없는 경우 안내
        if (originalData === null) {

            alert(

                "옮길 예전 내역이 없습니다.\n\n" +

                "이전에 사용했던 브라우저와 접속 주소를 확인해주세요."

            );

            updateMigrationButton();

            return;

        }

        // 예전 데이터 가져오기
        oldRecords = getOldRecords();

    } catch (error) {

        alert(
            "예전 내역 확인 실패: " +
            error.message
        );

        console.error(error);

        return;

    }

    // 저장된 내역이 0건인 경우
    if (oldRecords.length === 0) {

        alert("옮길 예전 내역이 없습니다.");

        updateMigrationButton();

        return;

    }

    // 현재 로그인한 사용자 정보
    const userId = currentUser.id;

    const email = currentUser.email || "현재 계정";

    const sessionVersion = authVersion;

    // 옮기기 전 확인창
    const confirmed = confirm(

        `예전 내역 ${oldRecords.length}건을 옮기시겠습니까?\n\n` +

        `이전할 계정: ${email}\n\n` +

        "Supabase 저장에 성공하면 브라우저의 예전 내역이 삭제됩니다."

    );

    // 취소한 경우 실행하지 않음
    if (!confirmed) {

        return;

    }

    // 이전 시작
    migratingRecords = true;

    // 버튼 상태 변경
    updateMigrationButton();

    // 다른 작업 버튼 잠금
    addButton.disabled = true;

    logoutButton.disabled = true;

    deleteSelected.disabled = true;

    deleteAll.disabled = true;

    let serverSaved = false;

    try {

        // Supabase에 맞는 형식으로 변환
        const transactions = convertOldRecords(
            oldRecords,
            userId
        );

        // 로그인 계정 변경 확인
        if (
            currentUser?.id !== userId ||
            sessionVersion !== authVersion
        ) {

            throw new Error(
                "로그인 계정이 변경되었습니다."
            );

        }

        // 원본 데이터 변경 확인
        if (
            localStorage.getItem("records") !== originalData
        ) {

            throw new Error(
                "예전 내역이 변경되었습니다. 다시 시도해주세요."
            );

        }

        // Supabase에 전체 내역 저장
        const { error } = await db

            .from("transactions")

            .insert(transactions);

        // 저장 실패 시 오류 발생
        if (error) {

            throw error;

        }

        // Supabase 저장 성공
        serverSaved = true;

        // 이전 중 원본 데이터가 변경되었는지 확인
        if (
            localStorage.getItem("records") !== originalData
        ) {

            throw new Error(
                "서버 저장은 성공했지만 브라우저의 예전 내역이 변경되었습니다."
            );

        }

        // 저장 성공 시에만 LocalStorage 내역 삭제
        localStorage.removeItem("records");

        // 로그인 상태가 유지된 경우
        if (
            currentUser?.id === userId &&
            sessionVersion === authVersion
        ) {

            // 전체 기간 조회
            yearFilter.value = "";

            monthFilter.value = "";

            updateDayOptions();

            dayFilter.value = "";

            selectedIds.clear();

            // 내역 다시 불러오기
            await loadRecords();

        }

        // 성공 알림
        alert(

            `📦 예전 내역 ${transactions.length}건을 ` +

            "성공적으로 옮겼습니다."

        );

    } catch (error) {

        if (serverSaved) {

            alert(

                "Supabase 저장은 성공했습니다.\n\n" +

                "예전 내역 처리 중 문제가 발생했습니다.\n\n" +

                "중복 저장을 막기 위해 다시 옮기기 전에 Supabase 내역을 확인해주세요.\n\n" +

                error.message

            );

            if (
                currentUser?.id === userId &&
                sessionVersion === authVersion
            ) {

                await loadRecords();

            }

        } else {

            // 저장 실패 시 기존 내역 유지
            alert(

                "예전 내역 옮기기 실패: " +

                error.message +

                "\n\n기존 데이터는 삭제하지 않았습니다."

            );

        }

        console.error(error);

    } finally {

        // 이전 완료 후 상태 복구
        migratingRecords = false;

        addButton.disabled = false;

        logoutButton.disabled = false;

        deleteSelected.disabled = false;

        deleteAll.disabled = false;

        // 이전 완료 후에도 버튼 계속 표시
        updateMigrationButton();

    }

}


// ========================================
// 45. 예전 내역 옮기기 버튼 클릭
// ========================================

migrationButton.addEventListener(
    "click",
    migrateOldRecords
);


// ========================================
// 46. LocalStorage 변경 감지
// ========================================

window.addEventListener("storage", function(event) {

    if (
        event.key === "records" ||
        event.key === null
    ) {

        updateMigrationButton();

    }

});


// ========================================
// 47. 프로그램 처음 실행
// ========================================

// 오늘 날짜 설정
dateInput.value = getToday();

// 날짜 조회 목록 생성
setupDateFilters();

// 카테고리 생성
updateCategories();

// 예전 내역 버튼 초기화
updateMigrationButton();

// 로그인 상태 확인 및 내역 조회
initializeAuth();