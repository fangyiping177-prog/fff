# MCP 服务模块
# 功能：检查/启动小红书 MCP 服务

import socket
import subprocess
import time
from pathlib import Path
from typing import Optional
import sys

# 添加父目录到路径
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

try:
    from config import paths
except ImportError:
    from config import paths as paths_module
    paths = paths_module.paths


def get_mcp_config() -> dict:
    """获取 MCP 配置"""
    try:
        config = paths.load_config()
        return config.get("mcp", {})
    except:
        return {
            "tool_dir": "D:/claude/xhs-auto/tools/xiaohongshu-mcp/release",
            "exe": "xiaohongshu-mcp-windows-amd64.exe",
            "port": 18060
        }


def check_port(port: int = 18060) -> bool:
    """检查端口是否有服务监听"""
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(1)
        result = sock.connect_ex(('127.0.0.1', port))
        sock.close()
        return result == 0
    except Exception:
        return False


def check_mcp_running() -> bool:
    """检查 MCP 服务是否运行"""
    config = get_mcp_config()
    port = config.get("port", 18060)
    return check_port(port)


def get_mcp_exe_path() -> Path:
    """获取 MCP 可执行文件路径"""
    config = get_mcp_config()
    tool_dir = Path(config.get("tool_dir", "D:/claude/xhs-auto/tools/xiaohongshu-mcp/release"))
    exe = config.get("exe", "xiaohongshu-mcp-windows-amd64.exe")
    return tool_dir / exe


def start_mcp(headless: bool = False, timeout: int = 30) -> bool:
    """启动 MCP 服务"""
    exe_path = get_mcp_exe_path()

    if not exe_path.exists():
        print(f"MCP 可执行文件不存在: {exe_path}")
        return False

    # 检查是否已运行
    if check_mcp_running():
        print("MCP 服务已在运行")
        return True

    # 启动服务
    try:
        cmd = [str(exe_path)]
        if headless:
            cmd.append("-headless=false")

        subprocess.Popen(cmd, cwd=str(exe_path.parent))

        # 等待服务启动
        for i in range(timeout):
            if check_mcp_running():
                print(f"MCP 服务已启动 (等待 {i+1} 秒)")
                return True
            time.sleep(1)

        print("MCP 服务启动超时")
        return False

    except Exception as e:
        print(f"启动 MCP 服务失败: {e}")
        return False


def stop_mcp() -> bool:
    """停止 MCP 服务"""
    # 注意：Windows 上没有简单的方法停止 MCP
    # 这里只是提示用户
    print("请手动停止 MCP 服务")
    return False


def ensure_mcp_running() -> bool:
    """确保 MCP 服务运行"""
    if check_mcp_running():
        return True

    print("MCP 服务未运行，正在启动...")
    return start_mcp()


if __name__ == "__main__":
    # 测试
    print("MCP 服务状态:")
    print(f"  运行中: {check_mcp_running()}")
    print(f"  路径: {get_mcp_exe_path()}")

    if not check_mcp_running():
        print("\n是否启动 MCP 服务? (y/n)")
        # 用户交互测试