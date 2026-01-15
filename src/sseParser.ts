import { SSEEvent, ChainEvent } from './types';

export class SSEParser {
  private events: ChainEvent[] = [];

  parseSSEData(text: string): ChainEvent[] {
    const lines = text.split('\n');
    const parsedEvents: ChainEvent[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // 支持两种格式:
      // 1. 标准格式: data: {"event":"xxx","data":"xxx"}
      // 2. message块格式: data:{"event":"xxx","data":"xxx"} (注意没有空格)
      if (line.startsWith('data:')) {
        try {
          // 移除 'data:' 或 'data: ' 前缀
          let jsonData = line.startsWith('data: ')
            ? line.substring(6)  // 'data: ' (with space)
            : line.substring(5); // 'data:' (without space)

          const parsed = JSON.parse(jsonData);

          // 检查是否已经包含 event 字段（新格式）
          if (parsed.event !== undefined) {
            parsedEvents.push({
              event: parsed.event,
              name: parsed.name || undefined,
              data: parsed.data !== undefined ? parsed.data : (parsed.data === null ? null : undefined),
              metadata: parsed.metadata || undefined,
            });
          } else {
            // 旧格式处理：使用 type 字段作为 event
            const eventType = parsed.type ? `type:${parsed.type}` : 'unknown';
            // 如果原始对象没有 data 字段，但有其他字段，将整个对象作为 data
            // 但排除 type, name, metadata 这些特殊字段
            let eventData = parsed.data;
            if (eventData === undefined && parsed.type) {
              // 创建一个新对象，包含除了 type 之外的所有字段
              const { type, name, metadata, ...rest } = parsed;
              if (Object.keys(rest).length > 0) {
                eventData = rest;
              }
            }
            parsedEvents.push({
              event: eventType,
              name: parsed.name || undefined,
              data: eventData !== undefined ? eventData : undefined,
              metadata: parsed.metadata || undefined,
            });
          }
        } catch (e) {
          console.error('Failed to parse SSE data:', line, e);
        }
      }
    }

    return parsedEvents;
  }

  parseFromFile(fileContent: string): ChainEvent[] {
    return this.parseSSEData(fileContent);
  }

  async connectToSSE(url: string, onEvent: (event: ChainEvent) => void): Promise<void> {
    const eventSource = new EventSource(url);

    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        const chainEvent: ChainEvent = {
          event: parsed.event || 'message',
          name: parsed.name || undefined,
          data: parsed.data || undefined,
          metadata: parsed.metadata || undefined,
        };
        onEvent(chainEvent);
      } catch (e) {
        console.error('Failed to parse event:', e);
      }
    };

    eventSource.onerror = (error) => {
      console.error('SSE connection error:', error);
      eventSource.close();
    };
  }

  extractWorkflowInfo(event: ChainEvent): {
    nodeName?: string;
    nodeType?: string;
    sessionId?: string;
    runId?: string;
    timestamp?: string;
    dsl?: any;
  } {
    return {
      nodeName: event.name || event.metadata?.node_name,
      nodeType: event.metadata?.node_type,
      sessionId: event.metadata?.session_id,
      runId: event.metadata?.run_id,
      timestamp: event.metadata?.created_time,
      dsl: event.data?.dsl
    };
  }
}
