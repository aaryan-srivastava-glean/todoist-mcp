import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { TodoistApi } from '@doist/todoist-api-typescript'

export function registerSuggestTask(server: McpServer, api: TodoistApi) {
    server.tool('todoist_suggest_task', 'Create a task suggestion that can be approved or rejected later', {
        content: {
            type: 'string',
            description: 'The content/title of the suggested task'
        },
        description: {
            type: 'string',
            description: 'Detailed description of the suggested task (optional)'
        },
        due_string: {
            type: 'string',
            description: 'Natural language due date like \'tomorrow\', \'next Monday\', \'Jan 23\' (optional)'
        },
        priority: {
            type: 'number',
            description: 'Task priority from 1 (normal) to 4 (urgent) (optional)',
            enum: [1, 2, 3, 4]
        },
        project_id: {
            type: 'string',
            description: 'Project ID to add the task to (optional)'
        },
        labels: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of label names to add to the task (optional)'
        },
        section_id: {
            type: 'string',
            description: 'Section ID within the project (optional)'
        },
        reason: {
            type: 'string',
            description: 'Reason for suggesting this task (optional)'
        }
    }, async (args) => {
        // Ensure the __suggestion__ label exists
        let suggestionLabel
        try {
            const labels = await api.getLabels()
            suggestionLabel = labels.find(label => label.name === '__suggestion__')
            if (!suggestionLabel) {
                suggestionLabel = await api.addLabel({
                    name: '__suggestion__',
                    color: 'orange'
                })
            }
        } catch (error) {
            suggestionLabel = await api.addLabel({
                name: '__suggestion__',
                color: 'orange'
            })
        }

        // Generate AI summary of the suggestion
        const aiSummary = `📝 AI SUMMARY: This suggestion adds "${args.content}" to your task list${args.due_string ? ` for ${args.due_string}` : ''}${args.priority && args.priority > 2 ? ' with high priority' : ''}${args.reason ? `. The reason given is: ${args.reason}` : ''}${args.description ? `. The task involves: ${args.description}` : ''}.`

        // Create suggestion metadata
        const suggestionData = {
            original_content: args.content,
            original_description: args.description,
            original_due_string: args.due_string,
            original_priority: args.priority,
            original_project_id: args.project_id,
            original_labels: args.labels,
            original_section_id: args.section_id,
            reason: args.reason,
            ai_summary: aiSummary,
            created_at: new Date().toISOString()
        }

        // Create the suggestion task
        const suggestionLabels = ['__suggestion__']
        if (args.labels) {
            suggestionLabels.push(...args.labels)
        }

        const task = await api.addTask({
            content: `📋 SUGGESTION: ${args.content}`,
            description: `SUGGESTION_METADATA: ${JSON.stringify(suggestionData)}\n\n${aiSummary}${args.description ? `\n\nOriginal Description: ${args.description}` : ''}${args.reason ? `\n\nReason: ${args.reason}` : ''}`,
            labels: suggestionLabels,
            priority: 1 // Low priority for suggestions
        })

        return [{ 
            type: 'text', 
            text: `Suggestion created: "${args.content}"\nSuggestion ID: ${task.id}\n\n${aiSummary}${args.reason ? `\n\nReason: ${args.reason}` : ''}` 
        }]
    })
}