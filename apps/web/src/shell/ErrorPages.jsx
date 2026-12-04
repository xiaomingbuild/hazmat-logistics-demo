// 403 / 404 / runtime error pages shared by every route.
import React from 'react';
import {Button, Result} from 'antd';

export function Forbidden({roleName, onHome}) {
  return (
    <Result
      status="403"
      title="当前角色没有此功能授权"
      subTitle={`当前演示角色为「${roleName}」。请在右上角切换到有权限的角色。`}
      extra={<Button onClick={onHome}>返回本角色首页</Button>}
    />
  );
}

export function NotFound({onHome, what = '页面'}) {
  return (
    <Result
      status="404"
      title={`${what}不存在`}
      subTitle="请检查地址，或从左侧菜单重新进入。"
      extra={<Button onClick={onHome}>返回本角色首页</Button>}
    />
  );
}

export class ErrorBoundary extends React.Component {
  state = {error: null};

  static getDerivedStateFromError(error) {
    return {error};
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Result
        status="error"
        title="页面加载失败"
        subTitle="演示数据仍保留在本机，可重新加载；如仍失败，请在演示工具中重置演示数据。"
        extra={<Button onClick={() => location.reload()}>重新加载</Button>}
      />
    );
  }
}
