import React, { useState, useCallback, useRef } from 'react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { useToast } from './components/ui/use-toast';
import { Upload, Link2, Zap, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import Timeline, { TimelineRef } from './components/Timeline';
import { SSEParser } from './sseParser';
import { ChainEvent } from './types';
import './globals.css';
import './styles.css';

const App: React.FC = () => {
  const [events, setEvents] = useState<ChainEvent[]>([]);
  const [sseUrl, setSseUrl] = useState<string>('');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [pastedText, setPastedText] = useState<string>('');
  const [isAllExpanded, setIsAllExpanded] = useState<boolean>(false);
  const timelineRef = useRef<TimelineRef>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const parserRef = useRef<SSEParser>(new SSEParser());

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const parsedEvents = parserRef.current.parseFromFile(content);
      setEvents(parsedEvents);
      toast({
        title: "成功",
        description: `成功解析 ${parsedEvents.length} 个事件`,
      });
    };
    reader.readAsText(file);
  }, [toast]);

  const handleConnectSSE = useCallback(() => {
    if (!sseUrl) {
      toast({
        title: "警告",
        description: "请输入 SSE URL",
        variant: "destructive",
      });
      return;
    }

    setIsConnected(true);
    setEvents([]);
    toast({
      title: "连接中",
      description: "正在连接...",
    });

    parserRef.current.connectToSSE(sseUrl, (event) => {
      setEvents(prev => [...prev, event]);
    });
  }, [sseUrl, toast]);

  const handleEventClick = useCallback((event: ChainEvent, index: number) => {
    // 事件点击由Timeline内部处理
  }, []);

  const handlePasteSSE = useCallback(() => {
    if (!pastedText.trim()) {
      toast({
        title: "警告",
        description: "请粘贴 SSE 数据",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('开始解析，输入内容长度:', pastedText.length);
      // 先解析并显示
      const parsedEvents = parserRef.current.parseSSEData(pastedText);
      console.log('解析结果:', parsedEvents, '事件数量:', parsedEvents.length);
      
      // 立即显示在 popup 中
      setEvents(parsedEvents);
      console.log('已设置事件状态');
      
      // 检查是否在 Chrome 扩展环境中
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.tabs) {
        // Chrome 扩展模式：保存数据并在新标签页打开
        chrome.storage.local.set({ sseData: pastedText }, () => {
          chrome.tabs.create({
            url: chrome.runtime.getURL('viewer.html')
          });
          toast({
            title: "成功",
            description: "正在新标签页打开...",
          });
        });
      } else {
        // 开发服务器模式：保存数据并跳转到 viewer 页面
        if (parsedEvents.length > 0) {
          // 保存到 sessionStorage 以便 viewer 页面读取
          sessionStorage.setItem('sseData', pastedText);
          toast({
            title: "成功",
            description: `解析到 ${parsedEvents.length} 个事件，正在跳转...`,
          });
          // 延迟跳转，让 toast 显示出来
          setTimeout(() => {
            window.location.href = '/viewer.html';
          }, 500);
        } else {
          toast({
            title: "警告",
            description: "未解析到有效的事件数据，请检查数据格式",
            variant: "destructive",
          });
        }
      }
      
      // 清空输入框
      setPastedText('');
    } catch (error) {
      console.error('解析错误:', error);
      toast({
        title: "错误",
        description: `解析失败: ${error instanceof Error ? error.message : '未知错误'}`,
        variant: "destructive",
      });
    }
  }, [pastedText, toast]);

  const handleClearEvents = useCallback(() => {
    setEvents([]);
    setIsAllExpanded(false);
    toast({
      title: "成功",
      description: "已清空",
    });
  }, [toast]);

  const handleToggleExpandAll = () => {
    if (isAllExpanded) {
      timelineRef.current?.collapseAll();
      toast({
        title: "信息",
        description: "已收缩所有事件",
      });
    } else {
      timelineRef.current?.expandAll();
      toast({
        title: "成功",
        description: "已展开所有事件",
      });
    }
    setIsAllExpanded(!isAllExpanded);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>📊 SSE Timeline Viewer</h1>
        <div className="controls">
          <div className="control-row">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.txt"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mr-2 h-4 w-4" />
              上传 SSE 文件
            </Button>
          </div>

          <div className="control-row">
            <div className="relative flex-1">
              <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="输入 SSE URL"
                value={sseUrl}
                onChange={(e) => setSseUrl(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button
              onClick={handleConnectSSE}
              disabled={!sseUrl || isConnected}
            >
              <Link2 className="mr-2 h-4 w-4" />
              {isConnected ? '已连接' : '连接'}
            </Button>
          </div>

          <div className="control-row paste-group">
            <Textarea
              placeholder="粘贴 SSE 事件字符串（例如：data: {...}）"
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={4}
              className="mb-2"
            />
            <Button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('按钮点击，当前输入:', pastedText);
                handlePasteSSE();
              }}
              disabled={!pastedText || !pastedText.trim()}
              size="lg"
              className="w-full"
              type="button"
            >
              <Zap className="mr-2 h-4 w-4" />
              解析并展示
            </Button>
          </div>

          {events.length > 0 && (
            <div className="control-row">
              <Button 
                onClick={handleClearEvents} 
                variant="destructive"
                className="w-full"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                清空 {events.length} 个事件
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="app-main">
        {events.length > 0 && (
          <div className="timeline-section">
            <div className="section-header">
              <div className="section-title">事件预览</div>
              <Button
                size="sm"
                onClick={handleToggleExpandAll}
              >
                {isAllExpanded ? (
                  <>
                    <ChevronUp className="mr-2 h-4 w-4" />
                    收缩全部
                  </>
                ) : (
                  <>
                    <ChevronDown className="mr-2 h-4 w-4" />
                    展开全部
                  </>
                )}
              </Button>
            </div>
            <Timeline ref={timelineRef} events={events} onEventClick={handleEventClick} />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
