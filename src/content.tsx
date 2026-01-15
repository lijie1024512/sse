import React, { useState, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { Button } from './components/ui/button';
import { Textarea } from './components/ui/textarea';
import { useToast } from './components/ui/use-toast';
import { Toaster } from './components/ui/toaster';
import { Zap, Trash2, X, Minimize2, Maximize2, ChevronDown, ChevronUp } from 'lucide-react';
import Timeline, { TimelineRef } from './components/Timeline';
import { SSEParser } from './sseParser';
import { ChainEvent } from './types';
import './globals.css';
import './content-styles.css';

const ContentApp: React.FC = () => {
  const [events, setEvents] = useState<ChainEvent[]>([]);
  const [pastedText, setPastedText] = useState<string>('');
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isAllExpanded, setIsAllExpanded] = useState<boolean>(false);
  const timelineRef = useRef<TimelineRef>(null);
  const { toast } = useToast();

  const parser = new SSEParser();

  const handlePasteSSE = useCallback(() => {
    if (!pastedText.trim()) {
      toast({
        title: "警告",
        description: "请粘贴 SSE 数据",
        variant: "destructive",
      });
      return;
    }

    // 保存数据到chrome.storage
    chrome.storage.local.set({ sseData: pastedText }, () => {
      // 打开新标签页显示viewer页面
      chrome.runtime.sendMessage({ action: 'openViewer' });
      toast({
        title: "成功",
        description: "正在新标签页打开...",
      });
      
      // 也在当前浮动面板中显示（可选）
      const parsedEvents = parser.parseSSEData(pastedText);
      setEvents(parsedEvents);
      setPastedText('');
    });
  }, [pastedText, toast]);

  const handleEventClick = useCallback((event: ChainEvent, index: number) => {
    // 事件点击由Timeline内部处理
  }, []);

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

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.sse-panel-header')) {
      setIsDragging(true);
      setDragOffset({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      });
    }
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y
      });
    }
  }, [isDragging, dragOffset, position]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // if (!isVisible) {
  //   return (
  //     <Button
  //       className="fixed left-6 top-6 z-[999999] h-10 w-20 rounded-lg"
  //       onClick={() => setIsVisible(true)}
  //     >
  //       🐱 小胖时间轴
  //     </Button>
  //   );
  // }

  return (
    <>
      <Toaster />
      <div
        className={`sse-floating-panel ${isMinimized ? 'minimized' : ''}`}
        style={{ left: position.x, top: position.y }}
        onMouseDown={handleMouseDown}
      >
        <div className="sse-panel-header">
          <h3>📊 SSE Timeline Viewer</h3>
          <div className="sse-panel-controls">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMinimized(!isMinimized)}
              className="text-white hover:bg-white/20 h-8 w-8 p-0"
            >
              {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsVisible(false)}
              className="text-white hover:bg-white/20 h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {!isMinimized && (
          <div className="sse-panel-body">
            <div className="sse-input-section">
              <Textarea
                placeholder="粘贴 SSE 事件字符串（例如：data: {...}）"
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                rows={4}
                className="mb-2"
              />
              <div className="sse-button-group">
                <Button
                  onClick={handlePasteSSE}
                  disabled={!pastedText.trim()}
                  className="w-full"
                >
                  <Zap className="mr-2 h-4 w-4" />
                  解析并在新标签页展示
                </Button>
                {events.length > 0 && (
                  <Button 
                    onClick={handleClearEvents}
                    variant="destructive"
                    className="w-full mt-2"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    清空 ({events.length})
                  </Button>
                )}
              </div>
            </div>

            {events.length > 0 && (
              <div className="sse-timeline-section">
                <div className="sse-section-header">
                  <div className="sse-section-title">事件预览 ({events.length})</div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleToggleExpandAll}
                  >
                    {isAllExpanded ? (
                      <>
                        <ChevronUp className="mr-2 h-4 w-4" />
                        收缩
                      </>
                    ) : (
                      <>
                        <ChevronDown className="mr-2 h-4 w-4" />
                        展开
                      </>
                    )}
                  </Button>
                </div>
                <Timeline ref={timelineRef} events={events} onEventClick={handleEventClick} />
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

// 创建容器并挂载React应用
const container = document.createElement('div');
container.id = 'sse-timeline-extension-root';
// document.body.appendChild(container);

const root = ReactDOM.createRoot(container);
root.render(<ContentApp />);
