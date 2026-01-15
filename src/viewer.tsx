import React, { useState, useEffect, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './components/ui/dialog';
import { Textarea } from './components/ui/textarea';
import { useToast } from './components/ui/use-toast';
import { Toaster } from './components/ui/toaster';
import { Copy, Download, Trash2, FileText, ChevronDown, ChevronUp, Edit, Loader2 } from 'lucide-react';
import Timeline, { TimelineRef } from './components/Timeline';
import { SSEParser } from './sseParser';
import { ChainEvent } from './types';
import './globals.css';
import './viewer-styles.css';

const ViewerApp: React.FC = () => {
  const [events, setEvents] = useState<ChainEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [rawText, setRawText] = useState<string>('');
  const [isAllExpanded, setIsAllExpanded] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingText, setEditingText] = useState<string>('');
  const timelineRef = useRef<TimelineRef>(null);
  const { toast } = useToast();
  const parserRef = useRef<SSEParser>(new SSEParser());

  useEffect(() => {
    // 从chrome.storage或sessionStorage中获取SSE数据
    if (typeof chrome !== 'undefined' && chrome.storage) {
      // Chrome 扩展模式
      chrome.storage.local.get(['sseData'], (result: { sseData?: string }) => {
        const sseText = result.sseData || '';
        setRawText(sseText);
        
        if (sseText) {
          const parsedEvents = parserRef.current.parseSSEData(sseText);
          setEvents(parsedEvents);
        }
        setLoading(false);
      });
    } else {
      // 开发服务器模式：从 sessionStorage 读取
      const sseText = sessionStorage.getItem('sseData') || '';
      setRawText(sseText);
      
      if (sseText) {
        const parsedEvents = parserRef.current.parseSSEData(sseText);
        setEvents(parsedEvents);
      }
      setLoading(false);
    }
  }, []); // 移除 parser 依赖，使用 ref 来访问 parser

  const handleEventClick = useCallback((event: ChainEvent, index: number) => {
    // 事件点击时的回调，现在由Timeline内部处理展开/折叠
  }, []);

  const handleClearEvents = useCallback(() => {
    setEvents([]);
    setRawText('');
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.remove(['sseData']);
    } else {
      sessionStorage.removeItem('sseData');
    }
    toast({
      title: "成功",
      description: "已清空所有事件",
    });
  }, [toast]);

  const handleDownloadRaw = () => {
    const blob = new Blob([rawText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sse-data-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: "成功",
      description: "下载成功",
    });
  };

  const handleCopyRaw = async () => {
    try {
      await navigator.clipboard.writeText(rawText);
      toast({
        title: "成功",
        description: "已复制到剪贴板",
      });
    } catch (err) {
      toast({
        title: "错误",
        description: "复制失败",
        variant: "destructive",
      });
      console.error('复制失败:', err);
    }
  };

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

  const handleOpenEditModal = () => {
    setEditingText(rawText);
    setIsModalOpen(true);
  };

  const handleModalCancel = () => {
    setIsModalOpen(false);
    setEditingText('');
  };

  const handleModalOk = () => {
    if (!editingText.trim()) {
      toast({
        title: "警告",
        description: "SSE 数据不能为空",
        variant: "destructive",
      });
      return;
    }

    try {
      const parsedEvents = parserRef.current.parseSSEData(editingText);
      
      if (parsedEvents.length === 0) {
        toast({
          title: "警告",
          description: "未解析到有效的 SSE 事件",
          variant: "destructive",
        });
        return;
      }

      setRawText(editingText);
      setEvents(parsedEvents);
      
      // 更新存储
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.set({ sseData: editingText });
      } else {
        sessionStorage.setItem('sseData', editingText);
      }
      
      // 收缩所有面板
      timelineRef.current?.collapseAll();
      setIsAllExpanded(false);
      
      setIsModalOpen(false);
      toast({
        title: "成功",
        description: `已更新！解析到 ${parsedEvents.length} 个事件`,
      });
    } catch (error) {
      toast({
        title: "错误",
        description: "解析失败，请检查数据格式",
        variant: "destructive",
      });
      console.error('解析错误:', error);
    }
  };

  if (loading) {
    return (
      <div className="viewer-loading">
        <div className="flex flex-col items-center justify-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-lg text-white">加载 SSE 数据中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="viewer-layout min-h-screen flex flex-col bg-background">
      <Toaster />
      
      {/* Header */}
      <header className="viewer-header bg-gradient-to-r from-primary to-purple-600 text-white shadow-lg">
        <div className="viewer-header-content max-w-7xl mx-auto px-12 py-4 flex justify-between items-center">
          <div className="header-left flex items-center gap-4">
            <FileText className="h-8 w-8" />
            <h1 className="text-2xl font-semibold m-0">SSE Timeline Viewer</h1>
          </div>
          <div className="header-actions flex items-center gap-4">
            <div className="bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2">
              <div className="text-xs text-white/85 mb-1">事件总数</div>
              <div className="text-xl font-semibold text-white">{events.length}</div>
            </div>
            <Button 
              variant="ghost"
              className="text-white hover:bg-white/20"
              onClick={handleCopyRaw}
            >
              <Copy className="mr-2 h-4 w-4" />
              复制原始数据
            </Button>
            <Button 
              variant="ghost"
              className="text-white hover:bg-white/20"
              onClick={handleDownloadRaw}
            >
              <Download className="mr-2 h-4 w-4" />
              下载
            </Button>
            {events.length > 0 && (
              <Button 
                variant="ghost"
                className="text-white hover:bg-white/20 hover:text-red-200"
                onClick={handleClearEvents}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                清空
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="viewer-content flex-1 p-12">
        <div className="content-inner max-w-7xl mx-auto">
          {events.length > 0 ? (
            <Card className="timeline-card">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-xl">📊 事件时间轴</CardTitle>
                    <CardDescription className="mt-1">点击任意事件查看详细信息</CardDescription>
                  </div>
                  <Button
                    variant="outline"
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
              </CardHeader>
              <CardContent>
                <Timeline ref={timelineRef} events={events} onEventClick={handleEventClick} />
              </CardContent>
            </Card>
          ) : (
            <Card className="empty-card text-center py-16">
              <CardContent>
                <div className="empty-description">
                  <h3 className="text-xl font-semibold mb-3">未找到 SSE 事件</h3>
                  <p className="text-muted-foreground mb-6">请确保粘贴的内容包含有效的 SSE 格式数据</p>
                  <div className="empty-example bg-muted border-2 border-dashed rounded-lg p-5 max-w-2xl mx-auto text-left">
                    <strong className="block mb-3 text-primary">示例格式：</strong>
                    <pre className="m-0 p-3 bg-background rounded text-sm overflow-x-auto font-mono">
                      data: {"{\"event\": \"on_chain_start\", \"data\": {...}}"}
                    </pre>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="viewer-footer text-center text-muted-foreground text-sm bg-card border-t py-4">
        <span>SSE Timeline Extension v1.0.0</span>
        <span className="mx-2">•</span>
        <span>Powered by React & Shadcn UI</span>
      </footer>

      {/* Floating Edit Button */}
      <Button
        className="fixed right-6 top-24 rounded-full h-12 w-12 shadow-lg"
        onClick={handleOpenEditModal}
        size="icon"
      >
        <Edit className="h-5 w-5" />
      </Button>

      {/* Edit Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              编辑 SSE 事件数据
            </DialogTitle>
            <DialogDescription>
              编辑完成后点击"应用更改"，时间轴将根据新数据重新渲染
            </DialogDescription>
          </DialogHeader>
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-sm text-blue-900 mb-4">
            💡 提示：编辑完成后点击"应用更改"，时间轴将根据新数据重新渲染
          </div>
          <div className="flex-1 overflow-hidden">
            <Textarea
              value={editingText}
              onChange={(e) => setEditingText(e.target.value)}
              placeholder='请输入 SSE 格式数据，例如：\ndata: {"event": "on_chain_start", "name": "我的代理", "data": {...}, "metadata": {...}}'
              className="h-full min-h-[300px] font-mono text-sm"
            />
          </div>
          <div className="flex justify-between items-center text-xs text-muted-foreground mt-2">
            <span>当前行数: {editingText.split('\n').length}</span>
            <span>字符数: {editingText.length}</span>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleModalCancel}>
              取消
            </Button>
            <Button onClick={handleModalOk}>
              <Download className="mr-2 h-4 w-4" />
              应用更改
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// 渲染应用
const container = document.getElementById('viewer-root');
if (container) {
  const root = ReactDOM.createRoot(container);
  root.render(<ViewerApp />);
}
