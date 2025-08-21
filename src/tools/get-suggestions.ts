import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { TodoistApi } from '@doist/todoist-api-typescript'

export function registerGetSuggestions(server: McpServer, api: TodoistApi) {
    server.tool('todoist_get_suggestions', 'Get all pending task suggestions', {}, async () => {
        // Get all tasks with the __suggestion__ label
        const tasks = await api.getTasks()
        const suggestions = tasks.filter(task => 
            task.labels?.includes('__suggestion__') && 
            task.content.startsWith('📋 SUGGESTION:')
        )

        if (suggestions.length === 0) {
            return [{ 
                type: 'text', 
                text: 'No pending suggestions found' 
            }]
        }

        const suggestionList = suggestions.map(suggestion => {
            const originalContent = suggestion.content.replace('📋 SUGGESTION: ', '')
            let reason = ''
            let aiSummary = ''
            
            // Extract reason and AI summary from description if present
            if (suggestion.description) {
                const reasonMatch = suggestion.description.match(/Reason: (.+?)(?:\n|$)/)
                if (reasonMatch) {
                    reason = ` (${reasonMatch[1]})`
                }
                
                const summaryMatch = suggestion.description.match(/📝 AI SUMMARY: (.+?)(?:\n|$)/)
                if (summaryMatch) {
                    aiSummary = `\n  Summary: ${summaryMatch[1]}`
                }
            }
            
            return `- ${originalContent}${reason}${aiSummary}\n  ID: ${suggestion.id}`
        }).join('\n\n')

        return [{ 
            type: 'text', 
            text: `Pending Suggestions:\n\n${suggestionList}` 
        }]
    })
}