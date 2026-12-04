#!/bin/sh
# 发布成功后推送钉钉通知
# 依赖环境变量：GITHUB_REPOSITORY、GITHUB_TOKEN、DINGTALK_ROBOT_TOKEN
set -e

if [ -z "$DINGTALK_ROBOT_TOKEN" ]; then
  echo "DINGTALK_ROBOT_TOKEN 未配置，跳过通知"
  exit 0
fi

REPO_NAME=${GITHUB_REPOSITORY#*/}
api="https://api.github.com/repos/$GITHUB_REPOSITORY/releases/latest"

resp=$(curl -fsSL \
  -H "Authorization: token $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  "$api")

html_url=$(printf '%s' "$resp" | jq -r '.html_url')
body=$(printf '%s' "$resp" | jq -r '.body')
version=${html_url##*/}

payload=$(jq -n \
  --arg title "$REPO_NAME 更新 $version" \
  --arg text "@所有人
# [$REPO_NAME($version)]($html_url)
$body" \
  '{msgtype: "markdown", markdown: {title: $title, text: $text}}')

curl -fsS -X POST \
  "https://oapi.dingtalk.com/robot/send?access_token=$DINGTALK_ROBOT_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "$payload"
