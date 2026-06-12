const { Router } = require("express");
const router = Router();

// 演示用硬编码凭证
const DEMO_USER = { username: "admin", password: "admin123" };

router.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "用户名和密码不能为空" });
  }
  if (username === DEMO_USER.username && password === DEMO_USER.password) {
    res.json({
      data: { token: "demo-token-2026", username, role: "管理员" },
      message: "登录成功",
    });
  } else {
    res.status(401).json({ error: "用户名或密码错误" });
  }
});

module.exports = router;
