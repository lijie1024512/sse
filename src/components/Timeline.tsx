import React, { useState, useImperativeHandle, forwardRef, useRef, useCallback } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { useToast } from './ui/use-toast';
import { Search, Clock, CheckCircle2, XCircle, PlayCircle, ChevronRight } from 'lucide-react';
import ReactJson from 'react-json-view';
import { ChainEvent } from '../types';
import { cn } from '@/lib/utils';

interface TimelineProps {
  events: ChainEvent[];
  onEventClick?: (event: ChainEvent, index: number) => void;
}

export interface TimelineRef {
  expandAll: () => void;
  collapseAll: () => void;
}

// ReactJson 的样式对象，避免每次渲染都创建新对象
const reactJsonStyle = {
  padding: '12px',
  borderRadius: '6px',
  backgroundColor: '#f5f5f5',
  fontSize: '13px',
} as const;

const Timeline = forwardRef<TimelineRef, TimelineProps>(({ events, onEventClick }, ref) => {
  const [activeKeys, setActiveKeys] = useState<string[]>([]);
  const [jumpNumber, setJumpNumber] = useState<string>('');
  const { toast } = useToast();

  // 根据序号计算实际索引（序号是1,3,5... 索引是0,1,2...）
  const getIndexFromNumber = (num: number): number => {
    return (num - 1) / 2;
  };

  // 根据索引计算序号
  const getNumberFromIndex = (index: number): number => {
    return index * 2 + 1;
  };

  // 暴露展开/收缩方法给父组件
  // 使用 ref 访问最新的 events，避免依赖项变化
  useImperativeHandle(ref, () => ({
    expandAll: () => {
      setActiveKeys(prev => {
        const allKeys = eventsRef.current.map((_, index) => index.toString());
        // 只在 keys 真正改变时才更新，避免不必要的重新渲染
        if (prev.length === allKeys.length && prev.every((key, i) => key === allKeys[i])) {
          return prev;
        }
        return allKeys;
      });
    },
    collapseAll: () => {
      setActiveKeys(prev => {
        // 如果已经是空数组，不更新
        if (prev.length === 0) {
          return prev;
        }
        return [];
      });
    }
  }), []); // 空依赖数组，使用 ref 访问最新值

  // 跳转到指定序号
  const handleJumpToNumber = () => {
    const num = parseInt(jumpNumber);
    
    if (isNaN(num) || num < 1) {
      toast({
        title: "警告",
        description: "请输入有效的序号",
        variant: "destructive",
      });
      return;
    }

    // 检查序号是否为奇数
    if (num % 2 === 0) {
      toast({
        title: "警告",
        description: "序号必须是奇数（1, 3, 5...）",
        variant: "destructive",
      });
      return;
    }

    const index = getIndexFromNumber(num);

    if (index >= events.length) {
      toast({
        title: "警告",
        description: `序号 ${num} 超出范围，最大序号为 ${getNumberFromIndex(events.length - 1)}`,
        variant: "destructive",
      });
      return;
    }

    // 展开对应的事件
    setActiveKeys([index.toString()]);
    
    // 滚动到对应位置
    setTimeout(() => {
      const elementId = `timeline-item-${index}`;
      const element = document.getElementById(elementId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast({
          title: "成功",
          description: `已跳转到序号 ${num}`,
        });
      }
    }, 100);

    setJumpNumber('');
  };

  const getEventColor = (eventType: string): string => {
    switch (eventType) {
      case 'on_chain_start':
        return 'bg-green-500';
      case 'on_chain_end':
        return 'bg-blue-500';
      case 'on_chain_error':
        return 'bg-red-500';
      case 'start':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getEventIcon = (eventType: string): React.ReactNode => {
    switch (eventType) {
      case 'on_chain_start':
        return <PlayCircle className="h-4 w-4" />;
      case 'on_chain_end':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'on_chain_error':
        return <XCircle className="h-4 w-4" />;
      case 'start':
        return <Clock className="h-4 w-4" />;
      default:
        return <ChevronRight className="h-4 w-4" />;
    }
  };

  const formatEventName = (event: ChainEvent): string => {
    return event.name || '';
  };

  const formatTime = (event: ChainEvent): string => {
    if (event.metadata?.created_time) {
      return new Date(event.metadata.created_time).toLocaleTimeString('zh-CN');
    }
    return '';
  };

  // 处理 Accordion 值变化
  // 使用 useRef 存储最新的 events 和 onEventClick，避免依赖项变化导致无限循环
  const eventsRef = useRef(events);
  const onEventClickRef = useRef(onEventClick);
  
  // 更新 ref
  eventsRef.current = events;
  onEventClickRef.current = onEventClick;

  const handleAccordionValueChange = useCallback((values: string[]) => {
    setActiveKeys(values);
    // 通知父组件最后一个激活的项
    if (values.length > 0) {
      const lastIndex = parseInt(values[values.length - 1]);
      if (!isNaN(lastIndex) && eventsRef.current[lastIndex]) {
        onEventClickRef.current?.(eventsRef.current[lastIndex], lastIndex);
      }
    }
  }, []); // 空依赖数组，使用 ref 访问最新值


  return (
    <div className="timeline-wrapper">
      <div className="timeline-jump-controls">
        <div className="flex gap-2 w-full">
          <Input
            placeholder="输入序号跳转（1, 3, 5...）"
            value={jumpNumber}
            onChange={(e) => setJumpNumber(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleJumpToNumber()}
            className="flex-1"
          />
          <Button 
            onClick={handleJumpToNumber}
          >
            <Search className="mr-2 h-4 w-4" />
            跳转
          </Button>
        </div>
        <div className="timeline-jump-hint">
          序号范围: 1 ~ {getNumberFromIndex(events.length - 1)} （奇数）
        </div>
      </div>
      
      <Accordion
        type="multiple"
        value={activeKeys}
        onValueChange={handleAccordionValueChange}
        className="space-y-2"
      >
        {events.map((event, index) => {
          const eventName = formatEventName(event);
          const eventTime = formatTime(event);
          const eventNumber = getNumberFromIndex(index);

          return (
            <div
              key={index}
              id={`timeline-item-${index}`}
              className="timeline-item-wrapper"
            >
              <div className="flex gap-4">
                {/* Timeline dot and line */}
                <div className="flex flex-col items-center">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-white",
                    getEventColor(event.event)
                  )}>
                    {getEventIcon(event.event)}
                  </div>
                  {index < events.length - 1 && (
                    <div className="w-0.5 h-full min-h-8 bg-border flex-1 mt-2" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 pb-4">
                  <AccordionItem value={index.toString()} className="border rounded-lg">
                    <AccordionTrigger className="px-4 py-3 hover:no-underline">
                      <div className="flex items-center justify-between w-full pr-4">
                        <div className="flex items-center gap-3 flex-1">
                          <Badge className="bg-primary text-primary-foreground font-bold text-xs">
                            {eventNumber}
                          </Badge>
                          <Badge variant="outline" className={cn(
                            "font-semibold text-xs",
                            event.event === 'on_chain_start' && "border-green-500 text-green-700",
                            event.event === 'on_chain_end' && "border-blue-500 text-blue-700",
                            event.event === 'on_chain_error' && "border-red-500 text-red-700",
                            event.event === 'start' && "border-purple-500 text-purple-700"
                          )}>
                            {event.event}
                          </Badge>
                          {eventName && (
                            <span className="font-medium text-sm">{eventName}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {eventTime && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {eventTime}
                            </span>
                          )}
                          {event.metadata?.run_id && (
                            <Badge variant="secondary" className="font-mono text-xs">
                              {event.metadata.run_id.substring(0, 8)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4">
                      <div className="json-viewer-wrapper">
                        {event.data !== undefined && event.data !== null && (
                          <div className="json-section">
                            <div className="json-section-title">📦 data</div>
                            {typeof event.data === 'object' ? (
                              <ReactJson
                                src={event.data}
                                theme="rjv-default"
                                iconStyle="triangle"
                                displayDataTypes={false}
                                displayObjectSize={true}
                                enableClipboard={true}
                                collapsed={2}
                                name={false}
                                style={reactJsonStyle}
                              />
                            ) : (
                              <div className="p-3 rounded-md bg-muted font-mono text-sm break-words">
                                {typeof event.data === 'string' ? `"${event.data}"` : String(event.data)}
                              </div>
                            )}
                          </div>
                        )}
                        {event.metadata && (
                          <div className="json-section">
                            <div className="json-section-title">🏷️ metadata</div>
                            <ReactJson
                              src={event.metadata}
                              theme="rjv-default"
                              iconStyle="triangle"
                              displayDataTypes={false}
                              displayObjectSize={true}
                              enableClipboard={true}
                              collapsed={2}
                              name={false}
                              style={reactJsonStyle}
                            />
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </div>
              </div>
            </div>
          );
        })}
      </Accordion>
    </div>
  );
});

Timeline.displayName = 'Timeline';

export default Timeline;
