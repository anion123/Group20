#!/bin/zsh
cd "${0:A:h}/run" || exit 1
jdk=$(/usr/libexec/java_home -v 21 2>/dev/null)
if [[ -z "$jdk" ]]; then print '请先安装 JDK 21。'; read -k 1; exit 1; fi
print '启动后用 Chrome 打开 http://127.0.0.1:8080/ 。按 Ctrl+C 结束。'
"$jdk/bin/java" -jar group20.jar
