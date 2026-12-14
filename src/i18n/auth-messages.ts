import type { Locale } from "./messages";
import type { AuthError } from "@/domain/auth";
type AuthMessages = {
  login: string; register: string; recover: string; welcome: string; join: string; email: string; password: string;
  passwordHelp: string; showPassword: string; hidePassword: string; noAccount: string; hasAccount: string;
  or: string; googleLogin: string; googleRegister: string; pending: string; back: string;
  account: string; signedIn: string; signOut: string; createQR: string; verified: string; unverified: string;
  googleLink: string; googleLinked: string; googleLinkHelp: string;
  errors: Record<AuthError, string>;
};
export const authMessages: Record<Locale, AuthMessages> = {
  th: {
    recover: "กู้รหัสผ่าน", login: "เข้าสู่ระบบ", register: "ลงทะเบียน", welcome: "ยินดีต้อนรับกลับสู่ QR Studio", join: "เริ่มต้นสร้างสรรค์กับบัญชี QR Studio ของคุณ",
    email: "อีเมล", password: "รหัสผ่าน", passwordHelp: "ใช้รหัสผ่าน 8–128 ตัวอักษร", showPassword: "แสดงรหัสผ่าน", hidePassword: "ซ่อนรหัสผ่าน",
    noAccount: "ยังไม่มีบัญชี?", hasAccount: "มีบัญชีแล้ว?", or: "หรือ", googleLogin: "เข้าสู่ระบบด้วย Google", googleRegister: "ลงทะเบียนด้วย Google",
    pending: "กำลังดำเนินการ…", back: "กลับไปสร้าง QR", account: "บัญชีของฉัน", signedIn: "คุณเข้าสู่ระบบแล้ว", signOut: "ออกจากระบบ", createQR: "สร้าง QR Code",
    verified: "ยืนยันอีเมลแล้ว", unverified: "ยังไม่ได้ยืนยันอีเมล",
    googleLink: "เชื่อมบัญชี Google", googleLinked: "เชื่อมบัญชี Google แล้ว", googleLinkHelp: "เลือกบัญชี Google ที่ใช้อีเมลเดียวกัน ครั้งถัดไปจะเข้าสู่ระบบด้วย Google ได้ โดยใช้บัญชีและ QR เดิม",
    errors: { otpInvalid: "รหัสยืนยันไม่ถูกต้อง กรุณาตรวจรหัสล่าสุดหรือลองส่งใหม่", otpExpired: "รหัสยืนยันหมดอายุ กรุณาขอรหัสใหม่", passwordMismatch: "รหัสผ่านทั้งสองช่องไม่ตรงกัน", accountNotLinked: "บัญชี Google นี้ยังไม่ได้เชื่อมกับบัญชีเดิม กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่านเดิม แล้วไปที่บัญชีของฉันเพื่อเชื่อม Google", oauthCancelled: "ยังไม่ได้อนุญาตให้เข้าสู่ระบบด้วย Google กรุณาลองอีกครั้ง", sessionExpired: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้งก่อนเชื่อม Google", linkFailed: "เชื่อม Google ไม่สำเร็จ กรุณาเลือกบัญชี Google ที่ใช้อีเมลเดียวกับบัญชีนี้ แล้วลองอีกครั้ง", email: "กรอกอีเมลให้ถูกต้อง", passwordRequired: "กรอกรหัสผ่าน", passwordLength: "ใช้รหัสผ่าน 8–128 ตัวอักษร", invalidCredentials: "อีเมลหรือรหัสผ่านไม่ถูกต้อง", accountExists: "ไม่สามารถสร้างบัญชีด้วยอีเมลนี้ได้ ลองเข้าสู่ระบบ", rateLimited: "คุณลองหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่", verificationRequired: "อีเมลนี้ยังไม่ยืนยัน เลือก ลืมรหัสผ่าน เพื่อรับรหัสยืนยันและตั้งรหัสผ่านของบัญชีเดิม", unavailable: "เชื่อมต่อระบบบัญชีไม่สำเร็จ กรุณาลองอีกครั้ง" },
  },
  en: {
    recover: "Reset password", login: "Log in", register: "Sign up", welcome: "Welcome back to QR Studio", join: "Start creating with your QR Studio account",
    email: "Email", password: "Password", passwordHelp: "Use 8–128 characters", showPassword: "Show password", hidePassword: "Hide password",
    noAccount: "New to QR Studio?", hasAccount: "Already have an account?", or: "or", googleLogin: "Sign in with Google", googleRegister: "Sign up with Google",
    pending: "Please wait…", back: "Back to QR creator", account: "My account", signedIn: "You are signed in", signOut: "Sign out", createQR: "Create a QR code",
    verified: "Email verified", unverified: "Email not verified",
    googleLink: "Connect Google account", googleLinked: "Google account connected", googleLinkHelp: "Choose Google with the same email. You can then sign in with Google and keep your account and QR codes.",
    errors: { otpInvalid: "Invalid verification code. Check the latest code or request a new one.", otpExpired: "Your code expired. Request a new code.", passwordMismatch: "The passwords do not match.", accountNotLinked: "This Google account is not connected to your existing account. Sign in with your original email and password, then connect Google in My account.", oauthCancelled: "Google sign-in was not authorized. Please try again.", sessionExpired: "Your session expired. Sign in again before connecting Google.", linkFailed: "Could not connect Google. Choose the Google account with the same email as this account and try again.", email: "Enter a valid email address.", passwordRequired: "Enter your password.", passwordLength: "Use a password with 8–128 characters.", invalidCredentials: "Incorrect email or password.", accountExists: "Unable to create an account with this email. Try logging in.", rateLimited: "Too many attempts. Please wait and try again.", verificationRequired: "Your email is not verified. Choose Forgot password to verify it and set a password for your existing account.", unavailable: "Unable to connect. Please try again." },
  },
  "zh-CN": {
    recover: "重置密码", login: "登录", register: "注册", welcome: "欢迎回到 QR Studio", join: "创建 QR Studio 账号，开启创作之旅",
    email: "电子邮箱", password: "密码", passwordHelp: "请输入 8–128 个字符", showPassword: "显示密码", hidePassword: "隐藏密码",
    noAccount: "还没有账号？", hasAccount: "已有账号？", or: "或", googleLogin: "使用 Google 登录", googleRegister: "使用 Google 注册",
    pending: "正在处理…", back: "返回二维码生成器", account: "我的账号", signedIn: "你已登录", signOut: "退出登录", createQR: "生成二维码",
    verified: "邮箱已验证", unverified: "邮箱未验证",
    googleLink: "关联 Google 账号", googleLinked: "已关联 Google 账号", googleLinkHelp: "请选择使用相同邮箱的 Google 账号。之后可使用 Google 登录，并保留原账号和二维码。",
    errors: { otpInvalid: "验证码不正确，请使用最新验证码或重新发送。", otpExpired: "验证码已过期，请重新发送。", passwordMismatch: "两次输入的密码不一致。", accountNotLinked: "此 Google 账号尚未关联原账号。请先使用原邮箱和密码登录，再前往我的账号关联 Google。", oauthCancelled: "尚未授权使用 Google 登录，请重试。", sessionExpired: "会话已过期，请重新登录后再关联 Google。", linkFailed: "无法关联 Google。请选择与此账号邮箱相同的 Google 账号，然后重试。", email: "请输入有效的邮箱地址。", passwordRequired: "请输入密码。", passwordLength: "密码长度须为 8–128 个字符。", invalidCredentials: "邮箱或密码不正确。", accountExists: "无法使用此邮箱创建账号，请尝试登录。", rateLimited: "尝试次数过多，请稍后重试。", verificationRequired: "邮箱尚未验证，请选择忘记密码，验证邮箱并为原账号设置密码。", unavailable: "无法连接账号服务，请重试。" },
  },
};
