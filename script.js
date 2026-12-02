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

    // 로그인한 상태
    if (currentUser) {

        authScreen.hidden = true;
        appScreen.hidden = false;

        userEmail.textContent = currentUser.email || "";

        passwordInput.value = "";

        showAuthMessage("");

        // 로그인한 사용자가 변경되었을 때
        if (previousUserId !== currentUser.id) {

            authVersion++;

            // 로딩 상태 설정
            loadingRecords = true;
            loadFailed = false;

            // 이전 사용자의 화면 내역 비우기
            records = [];

            selectedIds.clear();

            resetForm(false);

            setupDateFilters();

            renderRecords();

            // 로그인한 사용자의 내역 불러오기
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

        // 로그인하지 않은 상태
        authScreen.hidden = false;
        appScreen.hidden = true;

        userEmail.textContent = "";
        passwordInput.value = "";

        // 진행 중인 조회 무효화
        loadVersion++;
        authVersion++;

        loadingRecords = false;
        loadFailed = false;

        // 로그아웃 시 화면 내역 비우기
        records = [];

        selectedIds.clear();

        resetForm(false);

        setupDateFilters();

        renderRecords();

    }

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

            // 이메일 회원가입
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

                passwordInput.autocomplete =
                    "current-password";

                passwordInput.value = "";

                showAuthMessage(
                    "가입 요청이 완료되었습니다. " +
                    "이메일 인증 메일을 확인해주세요."
                );

            }

        } else {

            // 이메일 로그인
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

    // 로그인 및 로그아웃 상태 감지
    db.auth.onAuthStateChange(function(event, session) {

        updateAuthScreen(session);

    });

    try {

        // 기존 로그인 세션 불러오기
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
// 12. Supabase 내역 조회
// ========================================

// 서버에서 불러온 가계부 내역
let records = [];

// 현재 수정 중인 내역
let editingId = null;

// 선택한 내역
const selectedIds = new Set();

// 조회 및 로그인 상태 확인 변수
let loadVersion = 0;
let authVersion = 0;

// 저장 진행 상태
let addingRecord = false;

// 내역 불러오기 상태 (추가)
let loadingRecords = false;

// 조회 실패 상태 (추가)
let loadFailed = false;


// 로그인한 사용자 본인의 내역 조회
async function loadRecords() {

    if (!db || !currentUser) {
        return;
    }

    const userId = currentUser.id;
    const version = ++loadVersion;

    // 내역 불러오기 시작 (추가)
    loadingRecords = true;
    loadFailed = false;

    // 불러오는 중 메시지 표시
    renderRecords();

    try {

        const allRows = [];
        const pageSize = 500;

        let offset = 0;

        // 여러 페이지의 내역 불러오기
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

            // 로그아웃 또는 사용자 변경 확인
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

        // Supabase 데이터를 기존 화면 형식으로 변환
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

        // 날짜 선택 목록 갱신
        setupDateFilters();

        // 기존 날짜 조회 조건 복원
        yearFilter.value = year;
        monthFilter.value = month;

        updateDayOptions();

        dayFilter.value = day;

        selectedIds.clear();

        // 내역 목록과 차트는 finally에서 업데이트

    } catch (error) {

        if (
            version !== loadVersion ||
            currentUser?.id !== userId
        ) {
            return;
        }

        // 조회 실패 상태 설정
        loadFailed = true;

        alert("내역 조회 실패: " + error.message);

        console.error(error);

    } finally {

        // 최신 조회만 로딩 상태 해제
        if (
            version === loadVersion &&
            currentUser?.id === userId
        ) {

            loadingRecords = false;

            // 로딩 메시지 제거 및 목록 업데이트
            renderRecords();

        }

    }

}


// ========================================
// 13. 기존 수정용 함수
// ========================================

// 수정은 아직 Supabase에 연결하지 않음
// 기존 LocalStorage 데이터는 변경하지 않음

function saveRecords() {

    // Supabase 수정 연동 전까지
    // 서버에 저장하지 않음

}


// ========================================
// 14. 오늘 날짜 가져오기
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
// 15. 날짜 표시 형식
// ========================================

function formatDate(date) {

    const [year, month, day] = date.split("-");

    return `${year}년 ${Number(month)}월 ${Number(day)}일`;

}


// ========================================
// 16. 금액 표시 형식
// ========================================

function formatMoney(amount) {

    return amount.toLocaleString("ko-KR") + "원";

}


// ========================================
// 17. 카테고리 자동 변경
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
// 18. 년, 월, 일 선택 목록 생성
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

    // 기존 내역에 포함된 년도 추가
    records.forEach(function(record) {

        const year = Number(record.date.split("-")[0]);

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

    yearFilter.value = currentYear;

    monthFilter.value = now.getMonth() + 1;

    updateDayOptions();

}


// ========================================
// 19. 월별 일수 자동 계산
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
// 20. 내역 추가 후 조회 날짜 설정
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
// 21. 년, 월, 일별 내역 조회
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
// 22. 날짜 조회 이벤트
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
// 23. 내역 추가 및 수정 (수정)
// ========================================

moneyForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // 저장 중에는 중복 실행 방지
    if (addingRecord) {
        return;
    }

    // 로그인 상태 확인
    if (!currentUser) {

        alert("로그인이 필요합니다.");

        return;

    }

    const date = dateInput.value;

    const type = typeInput.value;

    const category = categoryInput.value;

    // memo 내용을 description 컬럼에 저장
    const memo = descriptionInput.value.trim();

    const description = memo;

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

        // 기존 수정 기능은 화면에서만 유지
        setFilterDate(date);

        selectedIds.clear();

        saveRecords();

        resetForm();

        renderRecords();

        return;

    }

    // 중복 추가 방지
    if (addingRecord) {
        return;
    }

    // Supabase integer 컬럼 최대 금액 확인
    if (amount > 2147483647) {

        alert("금액은 2,147,483,647원 이하여야 합니다.");

        amountInput.focus();

        return;

    }

    const userId = currentUser.id;
    const sessionVersion = authVersion;

    // 저장 시작
    addingRecord = true;

    // 추가 버튼 잠금 (추가)
    addButton.disabled = true;

    // 버튼 글자 변경 (추가)
    addButton.textContent = "저장 중...";

    try {

        // Supabase transactions 테이블에 내역 추가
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

        // 오류 발생 시 처리
        if (error) {
            throw error;
        }

        // 내역 추가 도중 로그인 상태가 변경되었는지 확인
        if (
            currentUser?.id !== userId ||
            sessionVersion !== authVersion
        ) {
            return;
        }

        // 추가한 날짜로 조회 조건 변경
        setFilterDate(date);

        selectedIds.clear();

        // 입력창 초기화
        resetForm();

        // Supabase에서 내역 다시 불러오기
        await loadRecords();

    } catch (error) {

        // 저장 실패 시 오류 알림
        alert("내역 추가 실패: " + error.message);

        console.error(error);

    } finally {

        // 저장 성공 또는 실패 후 상태 초기화
        addingRecord = false;

        // 추가 버튼 잠금 해제 (추가)
        addButton.disabled = false;

        // 버튼 글자를 원래대로 변경 (추가)
        addButton.textContent =
            editingId === null ? "추가" : "수정 완료";

    }

});


// ========================================
// 24. 입력창 초기화
// ========================================

function resetForm(shouldFocus = true) {

    editingId = null;

    descriptionInput.value = "";

    amountInput.value = "";

    // 저장 중이면 버튼 글자 유지 (수정)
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
// 25. 테이블 셀 생성
// ========================================

function createCell(text, className = "") {

    const td = document.createElement("td");

    td.textContent = text;

    td.className = className;

    return td;

}


// ========================================
// 26. 내역 목록 화면 표시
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


    // ========================================
    // 불러오는 중 및 빈 목록 메시지 (수정)
    // ========================================

    // 로딩 메시지와 빈 목록 메시지는 같은 영역 사용
    emptyMessage.hidden =
        !loadingRecords && filteredRecords.length !== 0;

    emptyMessage.textContent = loadingRecords

        ? "⏳ 불러오는 중..."

        : loadFailed

            ? "내역을 불러오지 못했어요."

            : records.length === 0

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

        // 수입 및 지출 구분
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
// 27. 총수입, 총지출, 잔액 계산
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

    // 잔액에 따른 색상 변경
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
// 28. 수입 및 지출 비교 차트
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
// 29. 카테고리별 상세 차트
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
// 30. 공통 도넛 차트 생성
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

    // 도넛 차트 생성
    const donut = document.createElement("div");

    donut.className = "donut-chart";

    // 내역이 없는 경우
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

            // 흰색 구분선 크기
            const gap = Math.min(
                0.35,
                (end - start) * 0.08
            );

            const colorEnd = end - gap;

            // 카테고리 색상
            segments.push(
                `${item.color} ${start}% ${colorEnd}%`
            );

            // 흰색 구분선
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

    // 카테고리별 금액 및 비율 표시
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
// 31. 차트 상세 목록 생성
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

    // 카테고리 색상 표시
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
// 32. 내역 수정
// ========================================

function editRecord(id) {

    // 저장 중에는 수정 시작 방지
    if (addingRecord) {
        return;
    }

    if (!currentUser) {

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

    addButton.textContent =
        addingRecord ? "저장 중..." : "수정 완료";

    cancelButton.hidden = false;

    moneyForm.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

    descriptionInput.focus();

}


// ========================================
// 33. Supabase 내역 삭제
// ========================================

// 삭제 요청 중복 방지
let deletingRecords = false;


// 개별, 선택, 전체 삭제 공통 처리
async function deleteFromSupabase(ids = null) {

    // 로그인 및 삭제 진행 상태 확인
    if (!db || !currentUser || deletingRecords) {
        return;
    }

    const userId = currentUser.id;

    const sessionVersion = authVersion;

    deletingRecords = true;

    try {

        // 로그인한 사용자의 내역만 삭제
        let query = db
            .from("transactions")
            .delete()
            .eq("user_id", userId);

        // 개별 또는 선택 삭제일 때 ID 조건 추가
        if (ids !== null) {

            if (ids.length === 0) {
                return;
            }

            query = ids.length === 1
                ? query.eq("id", ids[0])
                : query.in("id", ids);

        }

        // Supabase 삭제 실행
        const { error } = await query;

        if (error) {
            throw error;
        }

        // 삭제 도중 로그인 사용자가 변경되었는지 확인
        if (
            currentUser?.id !== userId ||
            sessionVersion !== authVersion
        ) {
            return;
        }

        // 수정 중인 내역이 삭제된 경우 입력창 초기화
        if (ids === null || ids.includes(editingId)) {

            resetForm(false);

        }

        selectedIds.clear();

        // 삭제 후 내역 다시 불러오기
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

    }

}


// 개별 내역 삭제
async function deleteRecord(id) {

    if (!currentUser || deletingRecords) {
        return;
    }

    if (!confirm("해당 내역을 삭제하시겠습니까?")) {
        return;
    }

    await deleteFromSupabase([id]);

}


// ========================================
// 34. 전체 선택
// ========================================

selectAll.addEventListener("click", function() {

    getFilteredRecords().forEach(function(record) {

        selectedIds.add(record.id);

    });

    renderRecords();

});


// ========================================
// 35. 전체 선택 해제
// ========================================

deselectAll.addEventListener("click", function() {

    selectedIds.clear();

    renderRecords();

});


// ========================================
// 36. 선택한 내역 삭제
// ========================================

deleteSelected.addEventListener("click", async function() {

    if (!currentUser || deletingRecords) {
        return;
    }

    // 선택한 내역이 없는 경우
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
// 전체 기간의 로그인 사용자 내역 삭제
// ========================================

const deleteAll = document.getElementById("deleteAll");

deleteAll.addEventListener("click", async function() {

    if (!currentUser || deletingRecords) {
        return;
    }

    // 전체 삭제 확인
    if (!confirm(
        "현재 로그인한 사용자의 모든 기간 내역을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다."
    )) {
        return;
    }

    await deleteFromSupabase();

});


// ========================================
// 37. 프로그램 처음 실행
// ========================================

// 오늘 날짜 설정
dateInput.value = getToday();

// 년, 월, 일 조회 목록 생성
setupDateFilters();

// 카테고리 설정
updateCategories();

// 로그인 상태 확인 및 내역 불러오기
initializeAuth();